import { createHash } from "node:crypto";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../server.js";
import { webhookNotificationSchema } from "../schemas/webhookSchema.js";
import { parseNotificationText } from "../utils/notificationParser.js";
import {
  getClampedDate,
  getStartingInvoicePeriod,
} from "../utils/installmentHelper.js";

function buildWebhookExternalId(
  userId: number,
  cardId: number,
  date: Date,
  name: string,
  value: number,
): string {
  const dateKey = date.toISOString().slice(0, 10);
  const hash = createHash("sha256")
    .update(
      `${userId}|${cardId}|${dateKey}|${name.toLowerCase()}|${value.toFixed(2)}`,
    )
    .digest("hex")
    .slice(0, 24);

  return `wh_${hash}`;
}

export const WebhookController = {
  async handleNotification(req: Request, res: Response) {
    try {
      const parsedBody = webhookNotificationSchema.safeParse(req.body);

      if (!parsedBody.success) {
        return res.status(400).json({
          message: "Payload de notificação inválido",
          errors: parsedBody.error.flatten().fieldErrors,
        });
      }

      const { title, text, credit_card_id, date } = parsedBody.data;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ message: "Usuário não autenticado" });
      }

      const parsedTransaction = parseNotificationText(title, text);

      if (!parsedTransaction) {
        return res.status(200).json({
          message: "Notificação ignorada (não é uma transação válida)",
          ignored: true,
        });
      }

      const card = credit_card_id
        ? await prisma.creditCard.findFirst({
            where: { id: credit_card_id, user_id: userId },
          })
        : await prisma.creditCard.findFirst({
            where: { user_id: userId },
            orderBy: { id: "asc" },
          });

      if (!card) {
        return res.status(404).json({
          message: "Cartão de crédito não encontrado para vincular o gasto",
        });
      }

      let purchaseDate = parsedTransaction.date ?? new Date();

      if (date) {
        const parsedPayloadDate = new Date(date);
        if (!Number.isNaN(parsedPayloadDate.getTime())) {
          purchaseDate = parsedPayloadDate;
        }
      }

      const externalId = buildWebhookExternalId(
        userId!,
        card.id,
        purchaseDate,
        parsedTransaction.name,
        parsedTransaction.value,
      );

      const alreadyExists = await prisma.expense.findFirst({
        where: { user_id: userId, external_id: externalId },
      });

      if (alreadyExists) {
        return res.status(200).json({
          message: "Notificação duplicada ignorada",
          duplicate: true,
          expense_id: alreadyExists.id,
        });
      }

      const { month, year } = getStartingInvoicePeriod(
        purchaseDate,
        card.closing_day,
      );

      const expense = await prisma.$transaction(async (tx) => {
        const invoice = await tx.invoice.upsert({
          where: {
            credit_card_id_month_year: {
              credit_card_id: card.id,
              month,
              year,
            },
          },
          update: {
            total_amount: { increment: parsedTransaction.value },
          },
          create: {
            credit_card_id: card.id,
            month,
            year,
            closing_date: getClampedDate(year, month - 1, card.closing_day),
            due_date: getClampedDate(year, month - 1, card.due_day),
            total_amount: parsedTransaction.value,
            status: "OPEN",
          },
        });

        return tx.expense.create({
          data: {
            name: parsedTransaction.name,
            value: parsedTransaction.value,
            date: purchaseDate,
            invoice_id: invoice.id,
            external_id: externalId,
            user_id: userId,
          },
        });
      });

      return res.status(201).json({
        message: "Gasto registrado automaticamente via webhook",
        card_id: card.id,
        invoice_period: `${String(month).padStart(2, "0")}/${year}`,
        expense,
      });
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Erro ao processar webhook de notificação" });
    }
  },
};
