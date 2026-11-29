"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserController = void 0;
const userSchema_js_1 = require("../schemas/userSchema.js");
const server_1 = require("../server");
exports.UserController = {
    async updateIncome(req, res) {
        const income = Number(req.body.income);
        if (Number.isNaN(income) || income < 0) {
            return res
                .status(400)
                .json({ message: "Renda deve ser um número positivo" });
        }
        const user = await server_1.prisma.user.update({
            where: { id: req.user.id },
            data: { income: income },
        });
        return res.status(200).json(user);
    },
    async getSummary(req, res) {
        const userId = req.user.id;
        const user = await server_1.prisma.user.findUnique({ where: { id: userId } });
        const signature = await server_1.prisma.signature.aggregate({
            where: { user_id: userId },
            _sum: { value: true },
        });
        const investment = await server_1.prisma.investment.aggregate({
            where: { user_id: userId },
            _sum: { value: true },
        });
        const expense = await server_1.prisma.expense.aggregate({
            where: { user_id: userId },
            _sum: { value: true },
        });
        const income = Number(user?.income) || 0;
        const assinaturasTotal = Number(signature._sum.value) || 0;
        const investimentosTotal = Number(investment._sum.value) || 0;
        const gastosTotal = Number(expense._sum.value) || 0;
        return res.status(200).json({
            income,
            signature: assinaturasTotal,
            investment: investimentosTotal,
            expense: gastosTotal,
            totalGeral: assinaturasTotal + investimentosTotal + gastosTotal,
        });
    },
    async updateCapturePreference(req, res) {
        try {
            const validation = userSchema_js_1.updateCapturePreferenceSchema.safeParse(req.body);
            if (!validation.success) {
                return res.status(400).json({
                    message: "Dados inválidos",
                    errors: validation.error.flatten().fieldErrors,
                });
            }
            const { capture_method } = validation.data;
            const userId = req.user.id;
            const updatedUser = await server_1.prisma.user.update({
                where: { id: userId },
                data: { capture_method },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    capture_method: true,
                },
            });
            return res.status(200).json({
                message: "Preferência de captura atualizada com sucesso",
                user: updatedUser,
            });
        }
        catch (error) {
            console.error();
            return res.status(500).json({ message: "Erro interno do servidor" });
        }
    },
};
