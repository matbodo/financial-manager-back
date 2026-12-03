"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreditCardController = void 0;
const server_js_1 = require("../server.js");
exports.CreditCardController = {
    async create(req, res) {
        try {
            const userId = req.user.id;
            if (!userId) {
                return res.status(401).json({ message: "Ultilizador não autenticado" });
            }
            const { name, limit, closing_day, due_day, color, account_id } = req.body;
            if (account_id) {
                const account = await server_js_1.prisma.account.findFirst({
                    where: { id: Number(account_id), user_id: userId },
                });
                if (!account) {
                    return res
                        .status(404)
                        .json({ message: "Conta associada não encontrada" });
                }
            }
            const card = await server_js_1.prisma.creditCard.create({
                data: {
                    name,
                    limit,
                    closing_day: Number(closing_day),
                    due_day: Number(due_day),
                    ...(color ? { color } : {}),
                    account_id: account_id ? Number(account_id) : null,
                    user_id: userId,
                },
            });
            return res.status(201).json(card);
        }
        catch (error) {
            console.error();
            return res
                .status(500)
                .json({ message: "Erro ao criar cartão de crédito" });
        }
    },
    async list(req, res) {
        try {
            const userId = req.user.id;
            if (!userId) {
                return res.status(401).json({ message: "Ultilizador não autenticado" });
            }
            const cards = await server_js_1.prisma.creditCard.findMany({
                where: { user_id: userId },
                include: {
                    account: {
                        select: { id: true, name: true },
                    },
                    invoices: {
                        where: { status: "OPEN" },
                        orderBy: [{ year: "asc" }, { month: "asc" }],
                        take: 1,
                    },
                },
                orderBy: { created_at: "asc" },
            });
            return res.status(200).json(cards);
        }
        catch (error) {
            console.error();
            return res
                .status(500)
                .json({ message: "Erro ao listar cartões de crédito" });
        }
    },
    async update(req, res) {
        try {
            const userId = req.user?.id;
            const cardId = Number(req.params.id);
            if (!userId) {
                return res.status(401).json({ message: "Utilizador não autenticado" });
            }
            const existingCard = await server_js_1.prisma.creditCard.findFirst({
                where: { id: cardId, user_id: userId },
            });
            if (!existingCard) {
                return res.status(404).json({ message: "Cartão não encontrado" });
            }
            const { name, limit, closing_day, due_day, color, account_id } = req.body;
            if (account_id) {
                const account = await server_js_1.prisma.account.findFirst({
                    where: { id: Number(account_id), user_id: userId },
                });
                if (!account) {
                    return res
                        .status(404)
                        .json({ message: "Conta associada não encontrada" });
                }
            }
            const updatedCard = await server_js_1.prisma.creditCard.update({
                where: { id: cardId },
                data: {
                    ...(name !== undefined ? { name } : {}),
                    ...(limit !== undefined ? { limit } : {}),
                    ...(closing_day !== undefined
                        ? { closing_day: Number(closing_day) }
                        : {}),
                    ...(due_day !== undefined ? { due_day: Number(due_day) } : {}),
                    ...(color !== undefined ? { color } : {}),
                    ...(account_id !== undefined
                        ? { account_id: account_id ? Number(account_id) : null }
                        : {}),
                },
            });
            return res.status(200).json(updatedCard);
        }
        catch (error) {
            console.error(error);
            return res
                .status(500)
                .json({ message: "Erro ao atualizar cartão de crédito" });
        }
    },
    async delete(req, res) {
        try {
            const userId = req.user?.id;
            const cardId = Number(req.params.id);
            if (!userId) {
                return res.status(401).json({ message: "Utilizador não autenticado" });
            }
            const existingCard = await server_js_1.prisma.creditCard.findFirst({
                where: { id: cardId, user_id: userId },
            });
            if (!existingCard) {
                return res.status(404).json({ message: "Cartão não encontrado" });
            }
            await server_js_1.prisma.creditCard.delete({
                where: { id: cardId },
            });
            return res.status(200).json({ message: "Cartão removido com sucesso" });
        }
        catch (error) {
            console.error(error);
            return res
                .status(500)
                .json({ message: "Erro ao remover cartão de crédito" });
        }
    },
};
