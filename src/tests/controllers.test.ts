import { prisma } from "../server.js";
import type { Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { AccountController } from "../controllers/AccountController.js";
import { InvoiceController } from "../controllers/InvoiceController.js";

function createMockRes() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    send: vi.fn().mockReturnThis(),
  } as unknown as Response;
}

describe("Controllers (Unitário)", () => {
  describe("AccountController", () => {
    it("deve criar uma conta com dados válidos e retornar 201", async () => {
      const mockAccount = {
        id: 1,
        name: "Nubank Conta",
        type: "CHECKING",
        balance: 1500,
        color: "#820ad1",
        user_id: 1,
        created_at: new Date(),
      };

      vi.spyOn(prisma.account, "create").mockResolvedValueOnce(
        mockAccount as never,
      );

      const req = {
        user: { id: 1, email: "user@test.com" },
        body: { name: "Nubank Conta", type: "CHECKING", balance: 1500 },
      } as unknown as Request;
      const res = createMockRes();

      await AccountController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(mockAccount);
    });

    it("deve retornar 400 se o nome da conta estiver vazio (validação Zod)", async () => {
      const req = {
        user: { id: 1, email: "user@test.com" },
        body: { name: "", balance: 100 },
      } as unknown as Request;
      const res = createMockRes();

      await AccountController.create(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("deve calcular corretamente o saldo consolidado (totalBalance) ao listar contas", async () => {
      vi.spyOn(prisma.account, "findMany").mockResolvedValueOnce([
        { id: 1, name: "Conta Corrente", balance: "1250.55" },
        { id: 2, name: "Carteira", balance: "49.45" },
      ] as never);

      const req = {
        user: { id: 1, email: "user@test.com" },
      } as unknown as Request;
      const res = createMockRes();

      await AccountController.list(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          totalBalance: 1300,
        }),
      );
    });

    it("deve retornar 404 ao tentar excluir conta inexistente ou de outro usuário", async () => {
      vi.spyOn(prisma.account, "findFirst").mockResolvedValueOnce(null);

      const req = {
        user: { id: 1, email: "user@test.com" },
        params: { id: "999" },
      } as unknown as Request;
      const res = createMockRes();

      await AccountController.delete(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        message: "Conta não encontrada",
      });
    });
  });

  describe("InvoiceController", () => {
    it("deve retornar 400 se a fatura já estiver marcada como PAID", async () => {
      vi.spyOn(prisma.invoice, "findFirst").mockResolvedValueOnce({
        id: 7,
        status: "PAID",
      } as never);

      const req = {
        user: { id: 1, email: "user@test.com" },
        params: { id: "7" },
      } as unknown as Request;
      const res = createMockRes();

      await InvoiceController.pay(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: "Esta fatura já se encontra paga",
      });
    });

    it("deve atualizar status para PAID e preencher paid_at ao pagar fatura em aberto", async () => {
      vi.spyOn(prisma.invoice, "findFirst").mockResolvedValueOnce({
        id: 8,
        status: "OPEN",
      } as never);
      vi.spyOn(prisma.invoice, "update").mockResolvedValueOnce({
        id: 8,
        status: "PAID",
        paid_at: new Date(),
      } as never);

      const req = {
        user: { id: 1, email: "user@test.com" },
        params: { id: "8" },
      } as unknown as Request;
      const res = createMockRes();

      await InvoiceController.pay(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Fatura marcada como paga",
        }),
      );
    });
  });
});
