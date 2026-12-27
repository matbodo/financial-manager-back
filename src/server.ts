import "dotenv/config";
import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { router } from "./routes.js";
import { Sentry } from "./lib/sentry.js";
import { PrismaClient } from "@prisma/client";
import { swaggerDocument } from "./docs/swagger.js";
import { httpLogger, logger } from "./lib/logger.js";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { startSubscriptionJob } from "./jobs/subscriptionJob.js";
import { json } from "zod";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET não configurado");
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL não configurado");
}

const databaseUrl = new URL(process.env.DATABASE_URL);

const adapter = new PrismaMariaDb({
  host: databaseUrl.hostname,
  user: decodeURIComponent(databaseUrl.username),
  password: decodeURIComponent(databaseUrl.password),
  database: databaseUrl.pathname.slice(1),
  port: Number(databaseUrl.port || 3306),
  connectionLimit: 5,
  acquireTimeout: 30000,
  connectTimeout: 30000,
});

const prisma = new PrismaClient({ adapter });

const app = express();
app.set("trust proxy", 1);
const FRONTEND_URL = "https://financial-manager-dusky.vercel.app";

const allowedOrigins = [
  process.env.FRONTEND_URL || "https://financial-manager-dusky.vercel.app",
  "http://localhost:5173",
  "http://localhost:3001",
];

// 1. Middlewares globais
app.use(httpLogger);
app.use(
  cors({
    origin: allowedOrigins,
  }),
);
app.use(express.json());

// 2. Documentação Swagger
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.get("/docs.json", (_req, res) => res.json(swaggerDocument));

// 3. Rotas da API
app.use(router);

// 4. Captura de erros do Sentry (sempre após as rotas)
Sentry.setupExpressErrorHandler(app);

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    logger.error({ err }, "Unhandled application error");
    res.status(500).json({ message: "Erro interno do servidor" });
  },
);

// 6. Inicialização do servidor e jobs apenas fora do ambiente de testes
if (process.env.NODE_ENV !== "test") {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server is running on port ${port}`);
    startSubscriptionJob();
  });
}

export { app, prisma };
