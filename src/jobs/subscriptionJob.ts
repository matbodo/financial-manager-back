import cron from "node-cron";
import { prisma } from "../server.js";
import { sendEmail } from "../utils/sendEmail.js";
import { logger } from "../lib/logger.js";
import { Sentry } from "../lib/sentry.js";

export async function sendUpcomingSubscriptionReminders() {
  try {
    const now = new Date();
    const reminderDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 3,
    );
    const dayToRemind = reminderDate.getDate();
    const lastDayOfMonth = new Date(
      reminderDate.getFullYear(),
      reminderDate.getMonth() + 1,
      0,
    ).getDate();

    const signatures = await prisma.signature.findMany({
      where: { active: true, billing_day: { not: null } },
      include: { usuarios: { select: { name: true, email: true } } },
    });

    for (const signature of signatures) {
      const billingDay = Math.min(signature.billing_day!, lastDayOfMonth);
      if (billingDay !== dayToRemind || !signature.usuarios.email) continue;

      await sendEmail({
        to: signature.usuarios.email,
        subject: `Lembrete: ${signature.name} vence em 3 dias`,
        html: `<p>Olá${signature.usuarios.name ? `, ${signature.usuarios.name}` : ""}!</p><p>A assinatura <strong>${signature.name}</strong>, no valor de R$ ${Number(signature.value).toFixed(2)}, vence em 3 dias (${reminderDate.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}).</p>`,
      });
    }
  } catch (error) {
    logger.error(
      { err: error },
      "[CRON] Erro ao enviar lembretes de assinaturas",
    );
    Sentry.captureException(error);
  }
}

export async function processRecurringSubscription() {
  try {
    const now = new Date();
    const currentDay = now.getDate();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const isLastDayOfMonth = currentDay === lastDayOfMonth;

    const startOfMonth = new Date(currentYear, currentMonth, 1, 0, 0, 0);
    const endOfMonth = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);

    const dueSignatures = await prisma.signature.findMany({
      where: {
        active: true,
        ...(isLastDayOfMonth
          ? { billing_day: { gte: currentDay } }
          : { billing_day: currentDay }),
      },
    });

    logger.info(
      `[CRON] Assinaturas para processar no dia ${currentDay}: ${dueSignatures.length}.`,
    );

    if (dueSignatures.length === 0) {
      logger.info(
        `[CRON] Nenhuma assinatura para processar no dia ${currentDay}.`,
      );
      return;
    }

    let createdCount = 0;

    for (const signature of dueSignatures) {
      const alreadyProcessed = await prisma.expense.findFirst({
        where: {
          user_id: signature.user_id,
          name: signature.name,
          date: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
      });

      if (alreadyProcessed) continue;

      await prisma.expense.create({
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

    logger.info(
      `[CRON] Processamento concluído: ${createdCount} despesa(s) gerada(s).`,
    );
  } catch (error) {
    logger.error(
      { err: error },
      "[CRON] Erro ao processar assinaturas recorrentes",
    );
    Sentry.captureException(error);
  }
}

export function startSubscriptionJob() {
  cron.schedule("0 0 * * *", sendUpcomingSubscriptionReminders, {
    timezone: "America/Sao_Paulo",
  });

  cron.schedule(
    "5 0 * * *",
    async () => {
      logger.info(
        "[CRON] Iniciando o processamento de assinaturas recorrentes...",
      );
      await processRecurringSubscription();
    },
    {
      timezone: "America/Sao_Paulo",
    },
  );

  logger.info("[CRON] Agendador de assinaturas inicializado.");
}
