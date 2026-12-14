import type { NextFunction, Request, Response } from "express";
import { hashApiKey } from "../controllers/UserController.js";
import { Sentry } from "../lib/sentry.js";
import { logger } from "../lib/logger.js";
import { prisma } from "../server.js";

export async function apiKeyMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const rawKey = req.header("x-api-key")?.trim();

    if (!rawKey) {
      return res
        .status(401)
        .json({ message: "Header x-api-key não informado" });
    }

    const hashedKey = hashApiKey(rawKey);

    const user = await prisma.user.findUnique({
      where: { api_key_hash: hashedKey },
      select: { id: true, email: true },
    });

    if (!user) {
      return res.status(401).json({ message: "API Key inválida ou revogada" });
    }

    req.user = { id: user.id, email: user.email ?? "" };
    return next();
  } catch (error) {
    logger.error({ err: error }, "Erro interno ao validar API Key");
    Sentry.captureException(error);
    return res.status(500).json({ message: "Erro interno ao validar API Key" });
  }
}
