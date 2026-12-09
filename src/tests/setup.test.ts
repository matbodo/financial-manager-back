import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { app, prisma } from "../server.js";

describe("Ambiente de Testes (Supertest + Vitest)", () => {
  it("deve responder 200 OK na rota /health com banco mockado", async () => {
    vi.spyOn(prisma, "$queryRaw").mockResolvedValueOnce([1] as never);

    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.database).toBe("connected");
  });
});
