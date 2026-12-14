"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SignaturesController = void 0;
const sentry_js_1 = require("../lib/sentry.js");
const logger_js_1 = require("../lib/logger.js");
const server_js_1 = require("../server.js");
const signatureSchema_js_1 = require("../schemas/signatureSchema.js");
const buildListQuery_js_1 = require("../utils/buildListQuery.js");
exports.SignaturesController = {
    async create(req, res) {
        try {
            const validation = signatureSchema_js_1.createSignatureSchema.safeParse(req.body);
            if (!validation.success) {
                return res.status(400).json({
                    message: "Dados inválidos",
                    error: validation.error.flatten().fieldErrors,
                });
            }
            const { name, value, billing_day, category_id, account_id, date, active, } = validation.data;
            const userId = req.user.id;
            if (account_id) {
                const accountExists = await server_js_1.prisma.account.findFirst({
                    where: { id: account_id, user_id: userId },
                });
                if (!accountExists) {
                    return res.status(404).json({ message: "Conta não encontrada" });
                }
            }
            const signature = await server_js_1.prisma.signature.create({
                data: {
                    name,
                    value,
                    billing_day,
                    category_id: category_id ?? null,
                    account_id: account_id ?? null,
                    date: date ? new Date(date) : new Date(),
                    ...(active !== undefined && { active }),
                    user_id: userId,
                },
                include: {
                    category: true,
                    account: true,
                },
            });
            return res.status(201).json(signature);
        }
        catch (error) {
            logger_js_1.logger.error({ err: error }, "Erro ao criar assinatura");
            sentry_js_1.Sentry.captureException(error);
            return res.status(500).json({ message: "Erro interno do servidor" });
        }
    },
    async list(req, res) {
        try {
            const query = (0, buildListQuery_js_1.buildListQuery)(req, {
                userId: req.user.id,
                allowSortFields: ["date", "created_at", "value", "name"],
                dateField: "date",
            });
            const [signatures, totalItems] = await Promise.all([
                server_js_1.prisma.signature.findMany({
                    where: query.where,
                    skip: query.skip,
                    take: query.take,
                    orderBy: query.orderBy,
                    include: { category: true, account: true },
                }),
                server_js_1.prisma.signature.count({ where: query.where }),
            ]);
            return res
                .status(200)
                .json((0, buildListQuery_js_1.formatPaginationResponse)(signatures, totalItems, query.pagination.page, query.pagination.limit));
        }
        catch (error) {
            logger_js_1.logger.error({ err: error }, "Erro ao listar assinaturas");
            sentry_js_1.Sentry.captureException(error);
            return res.status(500).json({ message: "Erro interno do servidor" });
        }
    },
    async update(req, res) {
        try {
            const signatureId = Number(req.params.id);
            const userId = req.user.id;
            if (Number.isNaN(signatureId)) {
                return res.status(400).json({ message: "ID de assinatura inválido" });
            }
            const validation = signatureSchema_js_1.updateSignatureSchema.safeParse(req.body);
            if (!validation.success) {
                return res.status(400).json({
                    message: "Dados inválidos",
                    error: validation.error.flatten().fieldErrors,
                });
            }
            const signatureExisting = await server_js_1.prisma.signature.findFirst({
                where: {
                    id: signatureId,
                    user_id: userId,
                },
            });
            if (!signatureExisting) {
                return res.status(404).json({ message: "Assinatura não encontrada" });
            }
            const { name, value, active, category_id, account_id, billing_day, date, } = validation.data;
            if (account_id) {
                const accountExists = await server_js_1.prisma.account.findFirst({
                    where: { id: account_id, user_id: userId },
                });
                if (!accountExists) {
                    return res.status(404).json({ message: "Conta não encontrada" });
                }
            }
            const signatureUpdated = await server_js_1.prisma.signature.update({
                where: {
                    id: signatureExisting.id,
                },
                data: {
                    ...(name !== undefined && { name }),
                    ...(value !== undefined && { value }),
                    ...(active !== undefined && { active }),
                    ...(billing_day !== undefined && { billing_day }),
                    ...(category_id !== undefined && { category_id }),
                    ...(account_id !== undefined && { account_id }),
                    ...(date !== undefined && { date: new Date(date) }),
                },
                include: {
                    category: true,
                    account: true,
                },
            });
            return res.status(200).json(signatureUpdated);
        }
        catch (error) {
            logger_js_1.logger.error({ err: error }, "Erro ao atualizar assinatura");
            sentry_js_1.Sentry.captureException(error);
            return res.status(500).json({ message: "Erro interno do servidor" });
        }
    },
    async delete(req, res) {
        try {
            const signatureId = Number(req.params.id);
            if (Number.isNaN(signatureId)) {
                return res.status(400).json({ message: "ID de assinatura inválido" });
            }
            const signature = await server_js_1.prisma.signature.findFirst({
                where: {
                    id: signatureId,
                    user_id: req.user.id,
                },
            });
            if (!signature) {
                return res.status(404).json({ message: "Assinatura não encontrada" });
            }
            await server_js_1.prisma.signature.delete({
                where: {
                    id: signature.id,
                },
            });
            return res.status(200).json({ message: "Assinatura deletada" });
        }
        catch (error) {
            logger_js_1.logger.error({ err: error }, "Erro ao excluir assinatura");
            sentry_js_1.Sentry.captureException(error);
            return res.status(500).json({ message: "Erro interno do servidor" });
        }
    },
};
