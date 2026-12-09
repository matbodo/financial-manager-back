import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { describe, expect, it, vi } from "vitest";

function createMockRes() {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as unknown as Response;
  return res;
}

describe("authMiddleware (Unitário)", () => {
  const secret = process.env.JWT_SECRET ?? "fallback_secret";

  it("deve retornar 401 se o header Authorization estiver ausente", () => {
    const req = { headers: {} } as Request;
    const res = createMockRes();
    const next = vi.fn() as NextFunction;

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Token de autenticação ausente",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("deve retornar 401 se o token JWT for inválido ou adulterado", () => {
    const req = {
      headers: { authorization: "Bearer token_invalido_123" },
    } as Request;
    const res = createMockRes();
    const next = vi.fn() as NextFunction;

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Token de autenticação inválido",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("deve retornar 401 se o token JWT estiver expirado", () => {
    const expiredToken = jwt.sign({ id: 1, email: "teste@email.com" }, secret, {
      expiresIn: -10,
    });
    const req = {
      headers: { authorization: `Bearer ${expiredToken}` },
    } as Request;
    const res = createMockRes();
    const next = vi.fn() as NextFunction;

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("deve anexar req.user e chamar next() quando o token for válido", () => {
    const validToken = jwt.sign(
      { id: 42, email: "matheus@email.com" },
      secret,
      {
        expiresIn: "1h",
      },
    );
    const req = {
      headers: { authorization: `Bearer ${validToken}` },
    } as Request;
    const res = createMockRes();
    const next = vi.fn() as NextFunction;

    authMiddleware(req, res, next);

    expect(req.user).toMatchObject({ id: 42, email: "matheus@email.com" });
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });
});
