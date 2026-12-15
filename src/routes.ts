import { Router } from "express";
import { prisma } from "./server.js";
import { authLimiter } from "./middlewares/rateLimiter.js";
import { authMiddleware } from "./middlewares/AuthMiddleware.js";
import { apiKeyMiddleware } from "./middlewares/apiKeyMiddleware.js";
import { uploadStatementFile } from "./middlewares/uploadStatementFile.js";
import { InvestimentsController } from "./controllers/InvestimentsController.js";
import { SignaturesController } from "./controllers/SignaturesController.js";
import { CreditCardController } from "./controllers/CreditCardController.js";
import { ExpensesController } from "./controllers/ExpensesController.js";
import { CategoryController } from "./controllers/CategoryController.js";
import { WebhookController } from "./controllers/WebhookController.js";
import { InvoiceController } from "./controllers/InvoiceController.js";
import { AccountController } from "./controllers/AccountController.js";
import { SummaryController } from "./controllers/SummaryController.js";
import { ImportController } from "./controllers/ImportController.js";
import { BudgetController } from "./controllers/BudgetController.js";
import { ExportController } from "./controllers/ExportController.js";
import { AuthController } from "./controllers/AuthController.js";
import { UserController } from "./controllers/UserController.js";
import { updateCapturePreferenceSchema } from "./schemas/userSchema.js";
import { validateSchema } from "./schemas/validateSchema.js";
import { categorySchema } from "./schemas/categorySchema.js";
import {
  createExpenseSchema,
  updateExpenseSchema,
} from "./schemas/expenseSchema.js";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  refreshTokenSchema,
  registerSchema,
  loginSchema,
} from "./schemas/authSchema.js";
import {
  createCreditCardSchema,
  updateCreditCardSchema,
} from "./schemas/creditCardSchema.js";

const router = Router();

router.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return res.status(200).json({
      status: "ok",
      database: "connected",
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Healthcheck database failure:", error);
    return res.status(503).json({
      status: "error",
      database: "disconnected",
      timestamp: new Date().toISOString(),
    });
  }
});

router.post(
  "/login",
  authLimiter,
  validateSchema(loginSchema),
  AuthController.login,
);
router.post(
  "/register",
  authLimiter,
  validateSchema(registerSchema),
  AuthController.register,
);
router.post(
  "/forgot-password",
  authLimiter,
  validateSchema(forgotPasswordSchema),
  AuthController.forgotPassword,
);
router.post(
  "/reset-password",
  validateSchema(resetPasswordSchema),
  AuthController.resetPassword,
);
router.post(
  "/refresh-token",
  validateSchema(refreshTokenSchema),
  AuthController.refreshToken,
);
router.post(
  "/logout",
  validateSchema(refreshTokenSchema),
  AuthController.logout,
);

router.post("/budgets", authMiddleware, BudgetController.create);
router.get("/budgets/status", authMiddleware, BudgetController.getStatus);

router.get("/usuarios/me", authMiddleware, UserController.me);
router.patch("/usuarios/renda", authMiddleware, UserController.updateIncome);
router.patch(
  "/usuarios/preferencia-captura",
  authMiddleware,
  validateSchema(updateCapturePreferenceSchema),
  UserController.updateCapturePreference,
);

router.post("/assinaturas", authMiddleware, SignaturesController.create);
router.get("/assinaturas", authMiddleware, SignaturesController.list);
router.put("/assinaturas/:id", authMiddleware, SignaturesController.update);
router.delete("/assinaturas/:id", authMiddleware, SignaturesController.delete);

router.post("/investimentos", authMiddleware, InvestimentsController.create);
router.get("/investimentos", authMiddleware, InvestimentsController.list);
router.put("/investimentos/:id", authMiddleware, InvestimentsController.update);
router.delete(
  "/investimentos/:id",
  authMiddleware,
  InvestimentsController.delete,
);

router.post(
  "/gastos",
  authMiddleware,
  validateSchema(createExpenseSchema),
  ExpensesController.create,
);
router.post(
  "/gastos/importar",
  authMiddleware,
  uploadStatementFile,
  ImportController.importStatement,
);
router.get("/gastos", authMiddleware, ExpensesController.list);
router.put(
  "/gastos/:id",
  authMiddleware,
  validateSchema(updateExpenseSchema),
  ExpensesController.update,
);
router.delete("/gastos/:id", authMiddleware, ExpensesController.delete);
router.delete(
  "/gastos/parcelamento/:groupId",
  authMiddleware,
  ExpensesController.deleteInstallmentGroup,
);

router.post(
  "/cartoes",
  authMiddleware,
  validateSchema(createCreditCardSchema),
  CreditCardController.create,
);
router.get("/cartoes", authMiddleware, CreditCardController.list);
router.put(
  "/cartoes/:id",
  authMiddleware,
  validateSchema(updateCreditCardSchema),
  CreditCardController.update,
);
router.delete("/cartoes/:id", authMiddleware, CreditCardController.delete);

router.get(
  "/cartoes/:cardId/faturas",
  authMiddleware,
  InvoiceController.listByCard,
);
router.get("/faturas/:id", authMiddleware, InvoiceController.getById);
router.patch("/faturas/:id/pagar", authMiddleware, InvoiceController.pay);

router.post(
  "/categorias",
  authMiddleware,
  validateSchema(categorySchema),
  CategoryController.create,
);
router.get("/categorias", authMiddleware, CategoryController.list);
router.put(
  "/categorias/:id",
  authMiddleware,
  validateSchema(categorySchema),
  CategoryController.update,
);
router.delete("/categorias/:id", authMiddleware, CategoryController.delete);

router.get("/resumo", authMiddleware, UserController.getSummary);
router.get("/resumo/analitico", authMiddleware, SummaryController.analytical);
router.get(
  "/resumo/categorias",
  authMiddleware,
  SummaryController.categoryChart,
);
router.get(
  "/resumo/evolucao",
  authMiddleware,
  SummaryController.patrimonyEvolution,
);
router.get("/export/csv", authMiddleware, ExportController.exportCSV);
router.get("/export/pdf", authMiddleware, ExportController.exportPdf);

router.post("/contas", authMiddleware, AccountController.create);
router.get("/contas", authMiddleware, AccountController.list);
router.put("/contas/:id", authMiddleware, AccountController.update);
router.delete("/contas/:id", authMiddleware, AccountController.delete);

router.post("/usuarios/api-key", authMiddleware, UserController.generateApiKey);
router.delete("/usuarios/api-key", authMiddleware, UserController.revokeApiKey);

router.post(
  "/webhooks/notificacao",
  apiKeyMiddleware,
  WebhookController.handleNotification,
);

export { router };
