"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.router = void 0;
const express_1 = require("express");
const server_js_1 = require("./server.js");
const rateLimiter_js_1 = require("./middlewares/rateLimiter.js");
const AuthMiddleware_js_1 = require("./middlewares/AuthMiddleware.js");
const apiKeyMiddleware_js_1 = require("./middlewares/apiKeyMiddleware.js");
const uploadStatementFile_js_1 = require("./middlewares/uploadStatementFile.js");
const InvestimentsController_js_1 = require("./controllers/InvestimentsController.js");
const SignaturesController_js_1 = require("./controllers/SignaturesController.js");
const CreditCardController_js_1 = require("./controllers/CreditCardController.js");
const ExpensesController_js_1 = require("./controllers/ExpensesController.js");
const CategoryController_js_1 = require("./controllers/CategoryController.js");
const WebhookController_js_1 = require("./controllers/WebhookController.js");
const InvoiceController_js_1 = require("./controllers/InvoiceController.js");
const AccountController_js_1 = require("./controllers/AccountController.js");
const SummaryController_js_1 = require("./controllers/SummaryController.js");
const ImportController_js_1 = require("./controllers/ImportController.js");
const BudgetController_js_1 = require("./controllers/BudgetController.js");
const ExportController_js_1 = require("./controllers/ExportController.js");
const AuthController_js_1 = require("./controllers/AuthController.js");
const UserController_js_1 = require("./controllers/UserController.js");
const userSchema_js_1 = require("./schemas/userSchema.js");
const validateSchema_js_1 = require("./schemas/validateSchema.js");
const categorySchema_js_1 = require("./schemas/categorySchema.js");
const expenseSchema_js_1 = require("./schemas/expenseSchema.js");
const authSchema_js_1 = require("./schemas/authSchema.js");
const creditCardSchema_js_1 = require("./schemas/creditCardSchema.js");
const router = (0, express_1.Router)();
exports.router = router;
router.get("/health", async (_req, res) => {
    try {
        await server_js_1.prisma.$queryRaw `SELECT 1`;
        return res.status(200).json({
            status: "ok",
            database: "connected",
            uptime: Math.floor(process.uptime()),
            timestamp: new Date().toISOString(),
        });
    }
    catch (error) {
        console.error("Healthcheck database failure:", error);
        return res.status(503).json({
            status: "error",
            database: "disconnected",
            timestamp: new Date().toISOString(),
        });
    }
});
router.post("/login", rateLimiter_js_1.authLimiter, (0, validateSchema_js_1.validateSchema)(authSchema_js_1.loginSchema), AuthController_js_1.AuthController.login);
router.post("/register", rateLimiter_js_1.authLimiter, (0, validateSchema_js_1.validateSchema)(authSchema_js_1.registerSchema), AuthController_js_1.AuthController.register);
router.post("/forgot-password", rateLimiter_js_1.authLimiter, (0, validateSchema_js_1.validateSchema)(authSchema_js_1.forgotPasswordSchema), AuthController_js_1.AuthController.forgotPassword);
router.post("/reset-password", (0, validateSchema_js_1.validateSchema)(authSchema_js_1.resetPasswordSchema), AuthController_js_1.AuthController.resetPassword);
router.post("/refresh-token", (0, validateSchema_js_1.validateSchema)(authSchema_js_1.refreshTokenSchema), AuthController_js_1.AuthController.refreshToken);
router.post("/logout", (0, validateSchema_js_1.validateSchema)(authSchema_js_1.refreshTokenSchema), AuthController_js_1.AuthController.logout);
router.post("/budgets", AuthMiddleware_js_1.authMiddleware, BudgetController_js_1.BudgetController.create);
router.get("/budgets/status", AuthMiddleware_js_1.authMiddleware, BudgetController_js_1.BudgetController.getStatus);
router.get("/usuarios/me", AuthMiddleware_js_1.authMiddleware, UserController_js_1.UserController.me);
router.patch("/usuarios/renda", AuthMiddleware_js_1.authMiddleware, UserController_js_1.UserController.updateIncome);
router.patch("/usuarios/preferencia-captura", AuthMiddleware_js_1.authMiddleware, (0, validateSchema_js_1.validateSchema)(userSchema_js_1.updateCapturePreferenceSchema), UserController_js_1.UserController.updateCapturePreference);
router.post("/assinaturas", AuthMiddleware_js_1.authMiddleware, SignaturesController_js_1.SignaturesController.create);
router.get("/assinaturas", AuthMiddleware_js_1.authMiddleware, SignaturesController_js_1.SignaturesController.list);
router.put("/assinaturas/:id", AuthMiddleware_js_1.authMiddleware, SignaturesController_js_1.SignaturesController.update);
router.delete("/assinaturas/:id", AuthMiddleware_js_1.authMiddleware, SignaturesController_js_1.SignaturesController.delete);
router.post("/investimentos", AuthMiddleware_js_1.authMiddleware, InvestimentsController_js_1.InvestimentsController.create);
router.get("/investimentos", AuthMiddleware_js_1.authMiddleware, InvestimentsController_js_1.InvestimentsController.list);
router.put("/investimentos/:id", AuthMiddleware_js_1.authMiddleware, InvestimentsController_js_1.InvestimentsController.update);
router.delete("/investimentos/:id", AuthMiddleware_js_1.authMiddleware, InvestimentsController_js_1.InvestimentsController.delete);
router.post("/gastos", AuthMiddleware_js_1.authMiddleware, (0, validateSchema_js_1.validateSchema)(expenseSchema_js_1.createExpenseSchema), ExpensesController_js_1.ExpensesController.create);
router.post("/gastos/importar", AuthMiddleware_js_1.authMiddleware, uploadStatementFile_js_1.uploadStatementFile, ImportController_js_1.ImportController.importStatement);
router.get("/gastos", AuthMiddleware_js_1.authMiddleware, ExpensesController_js_1.ExpensesController.list);
router.put("/gastos/:id", AuthMiddleware_js_1.authMiddleware, (0, validateSchema_js_1.validateSchema)(expenseSchema_js_1.updateExpenseSchema), ExpensesController_js_1.ExpensesController.update);
router.delete("/gastos/:id", AuthMiddleware_js_1.authMiddleware, ExpensesController_js_1.ExpensesController.delete);
router.delete("/gastos/parcelamento/:groupId", AuthMiddleware_js_1.authMiddleware, ExpensesController_js_1.ExpensesController.deleteInstallmentGroup);
router.post("/cartoes", AuthMiddleware_js_1.authMiddleware, (0, validateSchema_js_1.validateSchema)(creditCardSchema_js_1.createCreditCardSchema), CreditCardController_js_1.CreditCardController.create);
router.get("/cartoes", AuthMiddleware_js_1.authMiddleware, CreditCardController_js_1.CreditCardController.list);
router.put("/cartoes/:id", AuthMiddleware_js_1.authMiddleware, (0, validateSchema_js_1.validateSchema)(creditCardSchema_js_1.updateCreditCardSchema), CreditCardController_js_1.CreditCardController.update);
router.delete("/cartoes/:id", AuthMiddleware_js_1.authMiddleware, CreditCardController_js_1.CreditCardController.delete);
router.get("/cartoes/:cardId/faturas", AuthMiddleware_js_1.authMiddleware, InvoiceController_js_1.InvoiceController.listByCard);
router.get("/faturas/:id", AuthMiddleware_js_1.authMiddleware, InvoiceController_js_1.InvoiceController.getById);
router.patch("/faturas/:id/pagar", AuthMiddleware_js_1.authMiddleware, InvoiceController_js_1.InvoiceController.pay);
router.post("/categorias", AuthMiddleware_js_1.authMiddleware, (0, validateSchema_js_1.validateSchema)(categorySchema_js_1.categorySchema), CategoryController_js_1.CategoryController.create);
router.get("/categorias", AuthMiddleware_js_1.authMiddleware, CategoryController_js_1.CategoryController.list);
router.put("/categorias/:id", AuthMiddleware_js_1.authMiddleware, (0, validateSchema_js_1.validateSchema)(categorySchema_js_1.categorySchema), CategoryController_js_1.CategoryController.update);
router.delete("/categorias/:id", AuthMiddleware_js_1.authMiddleware, CategoryController_js_1.CategoryController.delete);
router.get("/resumo", AuthMiddleware_js_1.authMiddleware, UserController_js_1.UserController.getSummary);
router.get("/resumo/analitico", AuthMiddleware_js_1.authMiddleware, SummaryController_js_1.SummaryController.analytical);
router.get("/resumo/categorias", AuthMiddleware_js_1.authMiddleware, SummaryController_js_1.SummaryController.categoryChart);
router.get("/resumo/evolucao", AuthMiddleware_js_1.authMiddleware, SummaryController_js_1.SummaryController.patrimonyEvolution);
router.get("/export/csv", AuthMiddleware_js_1.authMiddleware, ExportController_js_1.ExportController.exportCSV);
router.get("/export/pdf", AuthMiddleware_js_1.authMiddleware, ExportController_js_1.ExportController.exportPdf);
router.post("/contas", AuthMiddleware_js_1.authMiddleware, AccountController_js_1.AccountController.create);
router.get("/contas", AuthMiddleware_js_1.authMiddleware, AccountController_js_1.AccountController.list);
router.put("/contas/:id", AuthMiddleware_js_1.authMiddleware, AccountController_js_1.AccountController.update);
router.delete("/contas/:id", AuthMiddleware_js_1.authMiddleware, AccountController_js_1.AccountController.delete);
router.post("/usuarios/api-key", AuthMiddleware_js_1.authMiddleware, UserController_js_1.UserController.generateApiKey);
router.delete("/usuarios/api-key", AuthMiddleware_js_1.authMiddleware, UserController_js_1.UserController.revokeApiKey);
router.post("/webhooks/notificacao", apiKeyMiddleware_js_1.apiKeyMiddleware, WebhookController_js_1.WebhookController.handleNotification);
