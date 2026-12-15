"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserController = void 0;
exports.hashApiKey = hashApiKey;
const sentry_js_1 = require("../lib/sentry.js");
const logger_js_1 = require("../lib/logger.js");
const userSchema_js_1 = require("../schemas/userSchema.js");
const server_1 = require("../server");
const crypto_1 = require("crypto");
function hashApiKey(rawKey) {
    return (0, crypto_1.createHash)("sha256").update(rawKey).digest("hex");
}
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
            logger_js_1.logger.error({ err: error }, "Erro ao atualizar preferência de captura");
            sentry_js_1.Sentry.captureException(error);
            return res.status(500).json({ message: "Erro interno do servidor" });
        }
    },
    async generateApiKey(req, res) {
        try {
            const userId = req.user.id;
            const randomToken = (0, crypto_1.randomBytes)(32).toString("hex");
            const rawApiKey = `gf_live_${randomToken}`;
            const apiKeyHash = hashApiKey(rawApiKey);
            const apiKeyPrefix = `${rawApiKey.slice(0, 14)}...`;
            await server_1.prisma.user.update({
                where: { id: userId },
                data: {
                    api_key_hash: apiKeyHash,
                    api_key_prefix: apiKeyPrefix,
                    api_key_created_at: new Date(),
                },
            });
            return res.status(201).json({
                message: "API Key gerada com sucesso. Guarde-a em local seguro, pois ela não será exibida novamente.",
                apiKey: rawApiKey,
                prefix: apiKeyPrefix,
            });
        }
        catch (error) {
            logger_js_1.logger.error({ err: error }, "Erro ao gerar API Key");
            sentry_js_1.Sentry.captureException(error);
            return res.status(500).json({ message: "Erro ao gerar API Key" });
        }
    },
    async revokeApiKey(req, res) {
        try {
            const userId = req.user.id;
            await server_1.prisma.user.update({
                where: { id: userId },
                data: {
                    api_key_hash: null,
                    api_key_prefix: null,
                    api_key_created_at: null,
                },
            });
            return res.status(201).json({ message: "API Key revogada com sucesso" });
        }
        catch (error) {
            logger_js_1.logger.error({ err: error }, "Erro ao revogar API Key");
            sentry_js_1.Sentry.captureException(error);
            return res.status(500).json({ message: "Erro ao revogar API Key" });
        }
    },
    async me(req, res) {
        const user = await server_1.prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                name: true,
                email: true,
                income: true,
                capture_method: true,
                api_key_prefix: true,
                api_key_created_at: true,
            },
        });
        if (!user) {
            return res.status(404).json({ message: "Usuário não encontrado" });
        }
        return res.status(200).json(user);
    },
};
