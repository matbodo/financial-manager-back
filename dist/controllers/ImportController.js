"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImportController = void 0;
const sentry_js_1 = require("../lib/sentry.js");
const logger_js_1 = require("../lib/logger.js");
const statementParser_js_1 = require("../utils/statementParser.js");
const node_crypto_1 = require("node:crypto");
const server_js_1 = require("../server.js");
const installmentHelper_js_1 = require("../utils/installmentHelper.js");
function buildExternalId(cardId, date, name, value, rawFitId) {
    if (rawFitId)
        return `ofx_${cardId}_${rawFitId}`;
    const dateKey = date.toISOString().slice(0, 10);
    const hash = (0, node_crypto_1.createHash)("sha256")
        .update(`${cardId}|${dateKey}|${name.toLowerCase()}|${value.toFixed(2)}`)
        .digest("hex")
        .slice(0, 24);
    return `csv_${hash}`;
}
exports.ImportController = {
    async importStatement(req, res) {
        try {
            if (!req.file) {
                return res
                    .status(400)
                    .json({ message: "Nenhum arquivo enviado no campo 'file'" });
            }
            const creditCardId = Number(req.body.credit_card_id);
            const userId = req.user.id;
            if (!creditCardId || Number.isNaN(creditCardId)) {
                return res
                    .status(400)
                    .json({ message: "Informe um credit_card_id válido" });
            }
            const card = await server_js_1.prisma.creditCard.findFirst({
                where: { id: creditCardId, user_id: userId },
            });
            if (!card) {
                return res
                    .status(404)
                    .json({ message: "Cartão de crédito não encontrado" });
            }
            const parsed = await (0, statementParser_js_1.parseStatementFile)(req.file);
            if (parsed.length === 0) {
                return res.status(400).json({
                    message: "Nenhuma compra válida encontrada no arquivo enviado",
                });
            }
            // Gera os external_ids e verifica quais já existem no banco
            const prepared = parsed.map((item) => ({
                ...item,
                external_id: buildExternalId(card.id, item.date, item.name, item.value, item.external_id),
            }));
            const existing = await server_js_1.prisma.expense.findMany({
                where: {
                    user_id: userId,
                    external_id: { in: prepared.map((p) => p.external_id) },
                },
                select: { external_id: true },
            });
            const existingSet = new Set(existing.map((e) => e.external_id));
            const newTransactions = prepared.filter((item) => !existingSet.has(item.external_id));
            if (newTransactions.length === 0) {
                return res.status(200).json({
                    message: "Todas as transações deste arquivo já foram importadas",
                    imported_count: 0,
                    skipped_duplicates: prepared.length,
                });
            }
            // Agrupa o total a incrementar por período (mês/ano) da fatura
            const periodTotals = new Map();
            const itemsWithPeriod = newTransactions.map((item) => {
                const { month, year } = (0, installmentHelper_js_1.getStartingInvoicePeriod)(item.date, card.closing_day);
                const key = `${year}-${month}`;
                const current = periodTotals.get(key) ?? { month, year, total: 0 };
                current.total = Number((current.total + item.value).toFixed(2));
                periodTotals.set(key, current);
                return { ...item, month, year, key };
            });
            await server_js_1.prisma.$transaction(async (tx) => {
                // 1. Cria/atualiza cada fatura afetada em paralelo
                const periods = Array.from(periodTotals.entries());
                const invoices = await Promise.all(periods.map(([, p]) => tx.invoice.upsert({
                    where: {
                        credit_card_id_month_year: {
                            credit_card_id: card.id,
                            month: p.month,
                            year: p.year,
                        },
                    },
                    update: {
                        total_amount: { increment: p.total },
                    },
                    create: {
                        credit_card_id: card.id,
                        month: p.month,
                        year: p.year,
                        closing_date: (0, installmentHelper_js_1.getClampedDate)(p.year, p.month, card.closing_day),
                        due_date: (0, installmentHelper_js_1.getClampedDate)(p.year, p.month, card.due_day),
                        total_amount: p.total,
                        status: "OPEN",
                    },
                })));
                const invoiceIdByKey = new Map();
                periods.forEach(([key], idx) => {
                    invoiceIdByKey.set(key, invoices[idx].id);
                });
                // 2. Insere todos os gastos importados de uma só vez
                await tx.expense.createMany({
                    data: itemsWithPeriod.map((item) => ({
                        name: item.name,
                        value: item.value,
                        date: item.date,
                        invoice_id: invoiceIdByKey.get(item.key),
                        external_id: item.external_id,
                        user_id: userId,
                    })),
                });
            }, { maxWait: 10000, timeout: 15000 });
            return res.status(201).json({
                message: "Fatura importada com sucesso",
                imported_count: newTransactions.length,
                skipped_duplicates: prepared.length - newTransactions.length,
                total_imported_amount: Number(newTransactions.reduce((acc, i) => acc + i.value, 0).toFixed(2)),
            });
        }
        catch (error) {
            logger_js_1.logger.error({ err: error }, "Erro ao importar fatura");
            sentry_js_1.Sentry.captureException(error);
            return res.status(500).json({ message: "Erro ao importar fatura" });
        }
    },
};
