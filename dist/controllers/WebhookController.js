"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhookController = void 0;
const node_crypto_1 = require("node:crypto");
const server_js_1 = require("../server.js");
const webhookSchema_js_1 = require("../schemas/webhookSchema.js");
const notificationParser_js_1 = require("../utils/notificationParser.js");
const installmentHelper_js_1 = require("../utils/installmentHelper.js");
function buildWebhookExternalId(userId, cardId, date, name, value) {
    const dateKey = date.toISOString().slice(0, 10);
    const hash = (0, node_crypto_1.createHash)("sha256")
        .update(`${userId}|${cardId}|${dateKey}|${name.toLowerCase()}|${value.toFixed(2)}`)
        .digest("hex")
        .slice(0, 24);
    return `wh_${hash}`;
}
exports.WebhookController = {
    async handleNotification(req, res) {
        try {
            const parsedBody = webhookSchema_js_1.webhookNotificationSchema.safeParse(req.body);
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
            const parsedTransaction = (0, notificationParser_js_1.parseNotificationText)(title, text);
            if (!parsedTransaction) {
                return res.status(200).json({
                    message: "Notificação ignorada (não é uma transação válida)",
                    ignored: true,
                });
            }
            const card = credit_card_id
                ? await server_js_1.prisma.creditCard.findFirst({
                    where: { id: credit_card_id, user_id: userId },
                })
                : await server_js_1.prisma.creditCard.findFirst({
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
            const externalId = buildWebhookExternalId(userId, card.id, purchaseDate, parsedTransaction.name, parsedTransaction.value);
            const alreadyExists = await server_js_1.prisma.expense.findFirst({
                where: { user_id: userId, external_id: externalId },
            });
            if (alreadyExists) {
                return res.status(200).json({
                    message: "Notificação duplicada ignorada",
                    duplicate: true,
                    expense_id: alreadyExists.id,
                });
            }
            const { month, year } = (0, installmentHelper_js_1.getStartingInvoicePeriod)(purchaseDate, card.closing_day);
            const expense = await server_js_1.prisma.$transaction(async (tx) => {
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
                        closing_date: (0, installmentHelper_js_1.getClampedDate)(year, month - 1, card.closing_day),
                        due_date: (0, installmentHelper_js_1.getClampedDate)(year, month - 1, card.due_day),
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
        }
        catch (error) {
            console.error(error);
            return res
                .status(500)
                .json({ message: "Erro ao processar webhook de notificação" });
        }
    },
};
