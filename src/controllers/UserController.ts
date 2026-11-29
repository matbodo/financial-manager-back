import type { Request, Response } from "express";
import { updateCapturePreferenceSchema } from "../schemas/userSchema.js";
import { prisma } from "../server";
import { rmSync } from "fs";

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
      console.error();
      return res.status(500).json({ message: "Erro interno do servidor" });
    }
  },
};
