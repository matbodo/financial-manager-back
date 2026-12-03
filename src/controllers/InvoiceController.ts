import type { Request, Response } from "express";
import { prisma } from "../server.js";

export const InvoiceController = {
  async listByCard(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      const cardId = Number(req.params.cardId);

      if (!userId) {
        return res.status(401).json({ message: "Utilizador não autenticado" });
      }

      const card = await prisma.creditCard.findFirst({
        where: { id: cardId, user_id: userId },
      });

      if (!card) {
        return res.status(404).json({ message: "Cartão não encontrado" });
      }

      const invoices = await prisma.invoice.findMany({
        where: { credit_card_id: cardId },
        include: {
          _count: {
            select: { expenses: true },
          },
        },
        orderBy: [{ year: "desc" }, { month: "desc" }],
      });

      return res.status(200).json(invoices);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Erro ao listar faturas do cartão" });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      const invoiceId = Number(req.params.id);

      if (!userId) {
        return res.status(401).json({ message: "Utilizador não autenticado" });
      }

      const invoice = await prisma.invoice.findFirst({
        where: {
          id: invoiceId,
          credit_card: { user_id: userId },
        },
        include: {
          credit_card: {
            select: {
              id: true,
              name: true,
              color: true,
              closing_day: true,
              due_day: true,
            },
          },
          expenses: {
            orderBy: { date: "desc" },
          },
        },
      });

      if (!invoice) {
        return res.status(404).json({ message: "Fatura não encontrada" });
      }

      return res.status(200).json(invoice);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Erro ao consultar detalhes da fatura" });
    }
  },

  async pay(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      const invoiceId = Number(req.params.id);

      if (!userId) {
        return res.status(401).json({ message: "Utilizador não autenticado" });
      }

      const invoice = await prisma.invoice.findFirst({
        where: {
          id: invoiceId,
          credit_card: { user_id: userId },
        },
      });

      if (!invoice) {
        return res.status(404).json({ message: "Fatura não encontrada" });
      }

      if (invoice.status === "PAID") {
        return res
          .status(400)
          .json({ message: "Esta fatura já se encontra paga" });
      }

      const paidInvoice = await prisma.invoice.update({
        where: { id: invoiceId },
        data: {
          status: "PAID",
          paid_at: new Date(),
        },
      });

      return res.status(200).json({
        message: "Fatura marcada como paga",
        invoice: paidInvoice,
      });
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ message: "Erro ao registar pagamento da fatura" });
    }
  },
};
