import type { Request, Response } from "express";
import { Sentry } from "../lib/sentry.js";
import { logger } from "../lib/logger.js";
import { updateCapturePreferenceSchema } from "../schemas/userSchema.js";
import { prisma } from "../server";
import { createHash, randomBytes } from "crypto";

export function hashApiKey(rawKey: string): string {
  return createHash("sha256").update(rawKey).digest("hex");
}

export const UserController = {
  async updateIncome(req: Request, res: Response) {
    const income = Number(req.body.income);

    if (Number.isNaN(income) || income < 0) {
      return res
        .status(400)
        .json({ message: "Renda deve ser um número positivo" });
    }

    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: { income: income },
    });

    return res.status(200).json(user);
  },

  async getSummary(req: Request, res: Response) {
    const userId = req.user!.id;

    const user = await prisma.user.findUnique({ where: { id: userId } });

    const signature = await prisma.signature.aggregate({
      where: { user_id: userId },
      _sum: { value: true },
    });

    const investment = await prisma.investment.aggregate({
      where: { user_id: userId },
      _sum: { value: true },
    });

    const expense = await prisma.expense.aggregate({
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

  async updateCapturePreference(req: Request, res: Response) {
    try {
      const validation = updateCapturePreferenceSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          message: "Dados inválidos",
          errors: validation.error.flatten().fieldErrors,
        });
      }

      const { capture_method } = validation.data;
      const userId = req.user!.id;

      const updatedUser = await prisma.user.update({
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
    } catch (error) {
      logger.error({ err: error }, "Erro ao atualizar preferência de captura");
      Sentry.captureException(error);
      return res.status(500).json({ message: "Erro interno do servidor" });
    }
  },

  async generateApiKey(req: Request, res: Response) {
    try {
      const userId = req.user!.id;

      const randomToken = randomBytes(32).toString("hex");
      const rawApiKey = `gf_live_${randomToken}`;
      const apiKeyHash = hashApiKey(rawApiKey);
      const apiKeyPrefix = `${rawApiKey.slice(0, 14)}...`;

      await prisma.user.update({
        where: { id: userId },
        data: {
          api_key_hash: apiKeyHash,
          api_key_prefix: apiKeyPrefix,
          api_key_created_at: new Date(),
        },
      });

      return res.status(201).json({
        message:
          "API Key gerada com sucesso. Guarde-a em local seguro, pois ela não será exibida novamente.",
        apiKey: rawApiKey,
        prefix: apiKeyPrefix,
      });
    } catch (error) {
      logger.error({ err: error }, "Erro ao gerar API Key");
      Sentry.captureException(error);
      return res.status(500).json({ message: "Erro ao gerar API Key" });
    }
  },

  async revokeApiKey(req: Request, res: Response) {
    try {
      const userId = req.user!.id;

      await prisma.user.update({
        where: { id: userId },
        data: {
          api_key_hash: null,
          api_key_prefix: null,
          api_key_created_at: null,
        },
      });

      return res.status(201).json({ message: "API Key revogada com sucesso" });
    } catch (error) {
      logger.error({ err: error }, "Erro ao revogar API Key");
      Sentry.captureException(error);
      return res.status(500).json({ message: "Erro ao revogar API Key" });
    }
  },

  async me(req: Request, res: Response) {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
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
