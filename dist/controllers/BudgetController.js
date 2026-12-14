"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BudgetController = void 0;
const sentry_js_1 = require("../lib/sentry.js");
const logger_js_1 = require("../lib/logger.js");
const server_1 = require("../server");
class BudgetController {
    static async create(req, res) {
        try {
            const userId = req.user.id;
            const { category_id, amount, month, year } = req.body;
            const budget = await server_1.prisma.budget.upsert({
                where: {
                    user_id_category_id_month_year: {
                        user_id: userId,
                        category_id,
                        month,
                        year,
                    },
                },
                update: { amount },
                create: {
                    user_id: userId,
                    category_id,
                    month,
                    year,
                    amount: Number(amount),
                },
            });
            return res.status(200).json(budget);
        }
        catch (error) {
            logger_js_1.logger.error({ err: error }, "Erro ao definir orçamento");
            sentry_js_1.Sentry.captureException(error);
            return res.status(500).json({ message: "Erro ao definir orçamento" });
        }
    }
    static async getStatus(req, res) {
        try {
            const userId = req.user.id;
            const { month, year } = req.query;
            const currentDate = new Date();
            const targetMonth = month ? Number(month) : currentDate.getMonth() + 1;
            const targetYear = year ? Number(year) : currentDate.getFullYear();
            const budgets = await server_1.prisma.budget.findMany({
                where: { user_id: userId, month: targetMonth, year: targetYear },
                include: { category: true },
            });
            const startDate = new Date(targetYear, targetMonth - 1, 1);
            const endDate = new Date(targetYear, targetMonth, 1);
            const expensesGrouped = await server_1.prisma.expense.groupBy({
                by: ["category_id"],
                where: {
                    user_id: userId,
                    created_at: {
                        gte: startDate,
                        lt: endDate,
                    },
                    category_id: { not: null },
                },
                _sum: { value: true },
            });
            const statusReport = budgets.map((budget) => {
                const expenseData = expensesGrouped.find((e) => e.category_id === budget.category_id);
                const limit = Number(budget.amount);
                const spent = Number(expenseData?._sum.value || 0);
                const remainig = limit - spent;
                const percentageUsed = limit > 0 ? (spent / limit) * 100 : 0;
                return {
                    id: budget.id,
                    categoryId: budget.category_id,
                    categoryName: budget.category.name,
                    color: budget.category.icon,
                    limit,
                    spent,
                    remainig,
                    percentageUsed: Number(percentageUsed.toFixed(2)),
                };
            });
            return res.status(200).json({
                month: targetMonth,
                year: targetYear,
                budgets: statusReport,
            });
        }
        catch (error) {
            logger_js_1.logger.error({ err: error }, "Erro ao consultar status do orçamento");
            sentry_js_1.Sentry.captureException(error);
            return res
                .status(500)
                .json({ message: "Erro ao consultar status do orçamento" });
        }
    }
}
exports.BudgetController = BudgetController;
