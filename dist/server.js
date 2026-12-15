"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = exports.app = void 0;
require("dotenv/config");
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const routes_js_1 = require("./routes.js");
const sentry_js_1 = require("./lib/sentry.js");
const client_1 = require("@prisma/client");
const swagger_js_1 = require("./docs/swagger.js");
const logger_js_1 = require("./lib/logger.js");
const adapter_mariadb_1 = require("@prisma/adapter-mariadb");
const subscriptionJob_js_1 = require("./jobs/subscriptionJob.js");
if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET não configurado");
}
if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL não configurado");
}
const databaseUrl = new URL(process.env.DATABASE_URL);
const adapter = new adapter_mariadb_1.PrismaMariaDb({
    host: databaseUrl.hostname,
    user: decodeURIComponent(databaseUrl.username),
    password: decodeURIComponent(databaseUrl.password),
    database: databaseUrl.pathname.slice(1),
    port: Number(databaseUrl.port || 3306),
    connectionLimit: 5,
    acquireTimeout: 30000,
    connectTimeout: 30000,
});
const prisma = new client_1.PrismaClient({ adapter });
exports.prisma = prisma;
const app = (0, express_1.default)();
exports.app = app;
const FRONTEND_URL = "https://financial-manager-dusky.vercel.app";
const allowedOrigins = [
    process.env.FRONTEND_URL || "https://financial-manager-dusky.vercel.app",
    "http://localhost:5173",
    "http://localhost:3001",
];
// 1. Middlewares globais
app.use(logger_js_1.httpLogger);
app.use((0, cors_1.default)({
    origin: allowedOrigins,
}));
app.use(express_1.default.json());
// 2. Documentação Swagger
app.use("/docs", swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swagger_js_1.swaggerDocument));
app.get("/docs.json", (_req, res) => res.json(swagger_js_1.swaggerDocument));
// 3. Rotas da API
app.use(routes_js_1.router);
// 4. Captura de erros do Sentry (sempre após as rotas)
sentry_js_1.Sentry.setupExpressErrorHandler(app);
app.use((err, _req, res, _next) => {
    logger_js_1.logger.error({ err }, "Unhandled application error");
    res.status(500).json({ message: "Erro interno do servidor" });
});
// 6. Inicialização do servidor e jobs apenas fora do ambiente de testes
if (process.env.NODE_ENV !== "test") {
    const port = Number(process.env.PORT || 3000);
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
        (0, subscriptionJob_js_1.startSubscriptionJob)();
    });
}
