import { describe, expect, it, vi } from "vitest";
import { app, prisma } from "../server.js";
import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

const secret = process.env.JWT_SECRET ?? "test_jwt_secret_key_gest_api";

function generateTestToken(user = { id: 1, email: "testing@Mail.com" }) {
  return jwt.sign(user, secret, { expiresIn: "1h" });
}

describe("Testes de Integração - Rotas Principais", () => {
  describe("Autenticação e Proteção de Rotas", () => {
    it("deve bloquear acesso a rotas privadas sem token JWT (401)", async () => {
      const response = await request(app).get("/contas");

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty("message");
    });

    it("deve autenticar usuário com credenciais válidas em POST /login (200)", async () => {
      const hashedPassword = await bcrypt.hash("StrongPassword123", 10);
      const mockUser = {
        id: 1,
        name: "Matheus",
        email: "testing@mail.com",
        password: hashedPassword,
        password_hash: hashedPassword,
        created_at: new Date(),
      };

      vi.spyOn(prisma.user, "findFirst").mockResolvedValueOnce(
        mockUser as never,
      );

      const response = await request(app).post("/login").send({
        email: "testing@mail.com",
        password: "StrongPassword123",
      });

      //   console.log(response.body);
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("token");
    });

    it("deve rejeitar login com senha incorreta (401)", async () => {
      const hashedPassword = await bcrypt.hash("SenhaCorreta123", 10);

      vi.spyOn(prisma.user, "findUnique").mockResolvedValueOnce({
        id: 1,
        email: "testing@Mail.com",
        password: hashedPassword,
      } as never);

      const response = await request(app).post("/login").send({
        email: "testing@Mail.com",
        password: "SenhaErrada",
      });
      expect(response.status).toBe(401);
    });
  });
  describe("Contas (/contas)", () => {
    it("deve criar uma nova conta via POST /contas quando autenticado (201)", async () => {
      const token = generateTestToken();

      vi.spyOn(prisma.account, "create").mockResolvedValueOnce({
        id: 10,
        name: "Inter",
        type: "CHECKING",
        balance: 2500,
        color: "#ff7a00",
        user_id: 1,
        created_at: new Date(),
      } as never);

      const response = await request(app)
        .post("/contas")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "Inter",
          type: "CHECKING",
          balance: 2500,
          color: "#ff7a00",
        });

      expect(response.status).toBe(201);
      expect(response.body.name).toBe("Inter");
    });
  });

  describe("Cartões e Faturas (/cartoes e /faturas)", () => {
    it("deve validar closing_day e due_day inválidos via Zod em POST /cartoes (400)", async () => {
      const token = generateTestToken();

      const response = await request(app)
        .post("/cartoes")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "Cartão Inválido",
          limit: 3000,
          closing_day: 35,
          due_day: 0,
        });

      expect(response.status).toBe(400);
    });

    it("deve cadastrar um cartão válido em POST /cartoes (201)", async () => {
      const token = generateTestToken();

      vi.spyOn(prisma.creditCard, "create").mockResolvedValueOnce({
        id: 5,
        name: "XP Visa Infinite",
        limit: "10000",
        closing_day: 8,
        due_day: 15,
        color: "#000000",
        user_id: 1,
        account_id: null,
        created_at: new Date(),
      } as never);

      const response = await request(app)
        .post("/cartoes")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "XP Visa Infinite",
          limit: 10000,
          closing_day: 8,
          due_day: 15,
          color: "#000000",
        });

      expect(response.status).toBe(201);
      expect(response.body.id).toBe(5);
    });

    it("deve marcar fatura em aberto como paga via PATCH /faturas/:id/pagar (200)", async () => {
      const token = generateTestToken();

      vi.spyOn(prisma.invoice, "findFirst").mockResolvedValueOnce({
        id: 12,
        status: "OPEN",
        credit_card_id: 5,
      } as never);

      vi.spyOn(prisma.invoice, "update").mockResolvedValueOnce({
        id: 12,
        status: "PAID",
        paid_at: new Date(),
      } as never);

      const response = await request(app)
        .patch("/faturas/12/pagar")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe("Fatura marcada como paga");
    });
  });
});
