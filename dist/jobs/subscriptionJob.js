"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendUpcomingSubscriptionReminders = sendUpcomingSubscriptionReminders;
exports.processRecurringSubscription = processRecurringSubscription;
exports.startSubscriptionJob = startSubscriptionJob;
const node_cron_1 = __importDefault(require("node-cron"));
const server_js_1 = require("../server.js");
const sendEmail_js_1 = require("../utils/sendEmail.js");
const logger_js_1 = require("../lib/logger.js");
const sentry_js_1 = require("../lib/sentry.js");
async function sendUpcomingSubscriptionReminders() {
    try {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        const reminderDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3);
        const startOfReminderDay = new Date(reminderDate.getFullYear(), reminderDate.getMonth(), reminderDate.getDate(), 0, 0, 0, 0);
        const endOfReminderDay = new Date(reminderDate.getFullYear(), reminderDate.getMonth(), reminderDate.getDate(), 23, 59, 59, 999);
        const dayToRemind = reminderDate.getDate();
        const lastDayOfMonth = new Date(reminderDate.getFullYear(), reminderDate.getMonth() + 1, 0).getDate();
        const signatures = await server_js_1.prisma.signature.findMany({
            where: { active: true, billing_day: { not: null } },
            include: { usuarios: { select: { name: true, email: true } } },
        });
        for (const signature of signatures) {
            const billingDay = Math.min(signature.billing_day, lastDayOfMonth);
            if (billingDay !== dayToRemind || !signature.usuarios.email)
                continue;
            await (0, sendEmail_js_1.sendEmail)({
                to: signature.usuarios.email,
                subject: `Lembrete: ${signature.name} vence em 3 dias`,
                html: `<p>Olá${signature.usuarios.name ? `, ${signature.usuarios.name}` : ""}!</p><p>A assinatura <strong>${signature.name}</strong>, no valor de R$ ${Number(signature.value).toFixed(2)}, vence em 3 dias (${reminderDate.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}).</p>`,
            });
        }
        await server_js_1.prisma.invoice.updateMany({
            where: {
                status: "OPEN",
                closing_date: { lte: startOfToday },
            },
            data: { status: "CLOSED" },
        });
        const dueInvoices = await server_js_1.prisma.invoice.findMany({
            where: {
                status: { in: ["OPEN", "CLOSED"] },
                total_amount: { gt: 0 },
                due_date: {
                    gte: startOfReminderDay,
                    lte: endOfReminderDay,
                },
            },
            include: {
                credit_card: {
                    include: {
                        user: { select: { name: true, email: true } },
                    },
                },
            },
        });
        for (const invoice of dueInvoices) {
            const user = invoice.credit_card.user;
            if (!user.email)
                continue;
            const period = `${String(invoice.month).padStart(2, "0")}/${invoice.year}`;
            const formattedDueDate = new Date(invoice.due_date).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
            await (0, sendEmail_js_1.sendEmail)({
                to: user.email,
                subject: `Lembrete: Fatura ${invoice.credit_card.name} (${period}) vence em 3 dias`,
                html: `<p>Olá${user.name ? `, ${user.name}` : ""}!</p><p>A fatura <strong>${period}</strong> do cartão <strong>${invoice.credit_card.name}</strong>, no valor de <strong>R$ ${Number(invoice.total_amount).toFixed(2)}</strong>, vence em 3 dias (${formattedDueDate}).</p>`,
            });
        }
    }
    catch (error) {
        logger_js_1.logger.error({ err: error }, "[CRON] Erro ao enviar lembretes de assinaturas e faturas");
        sentry_js_1.Sentry.captureException(error);
    }
}
async function processRecurringSubscription() {
    try {
        const now = new Date();
        const currentDay = now.getDate();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const isLastDayOfMonth = currentDay === lastDayOfMonth;
        const startOfMonth = new Date(currentYear, currentMonth, 1, 0, 0, 0);
        const endOfMonth = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);
        const dueSignatures = await server_js_1.prisma.signature.findMany({
            where: {
                active: true,
                ...(isLastDayOfMonth
                    ? { billing_day: { gte: currentDay } }
                    : { billing_day: currentDay }),
            },
        });
        logger_js_1.logger.info(`[CRON] Assinaturas para processar no dia ${currentDay}: ${dueSignatures.length}.`);
        if (dueSignatures.length === 0) {
            logger_js_1.logger.info(`[CRON] Nenhuma assinatura para processar no dia ${currentDay}.`);
            return;
        }
        let createdCount = 0;
        for (const signature of dueSignatures) {
            const alreadyProcessed = await server_js_1.prisma.expense.findFirst({
                where: {
                    user_id: signature.user_id,
                    name: signature.name,
                    date: {
                        gte: startOfMonth,
                        lte: endOfMonth,
                    },
                },
            });
            if (alreadyProcessed)
                continue;
            await server_js_1.prisma.expense.create({
                data: {
                    user_id: signature.user_id,
                    name: signature.name,
                    value: signature.value,
                    date: now,
                    ...(signature.category_id && { category_id: signature.category_id }),
                    ...(signature.account_id && { account_id: signature.account_id }),
                },
            });
            createdCount++;
        }
        logger_js_1.logger.info(`[CRON] Processamento concluído: ${createdCount} despesa(s) gerada(s).`);
    }
    catch (error) {
        logger_js_1.logger.error({ err: error }, "[CRON] Erro ao processar assinaturas recorrentes");
        sentry_js_1.Sentry.captureException(error);
    }
}
function startSubscriptionJob() {
    node_cron_1.default.schedule("0 0 * * *", sendUpcomingSubscriptionReminders, {
        timezone: "America/Sao_Paulo",
    });
    node_cron_1.default.schedule("5 0 * * *", async () => {
        logger_js_1.logger.info("[CRON] Iniciando o processamento de assinaturas recorrentes...");
        await processRecurringSubscription();
    }, {
        timezone: "America/Sao_Paulo",
    });
    logger_js_1.logger.info("[CRON] Agendador de assinaturas inicializado.");
}
