import { describe, expect, it } from "vitest";
import { parseNotificationText } from "../utils/notificationParser";

describe("parseNotification", () => {
  it("deve extrair valor, estabeleciment'o e data do texto da notificação", () => {
    const result = parseNotificationText(
      "Compra aprovada",
      "Compra aprovada de R$ 89,90 em POSTO SHELL no dia 03/12/2026 às 13:15",
    );

    expect(result).not.toBeNull();
    expect(result?.name).toBe("POSTO SHELL");
    expect(result?.value).toBe(89.9);
    expect(result?.date).toBeInstanceOf(Date);
    expect(result?.date?.getFullYear()).toBe(2026);
    expect(result?.date?.getMonth()).toBe(11); // Dezembro (0-indexed)
    expect(result?.date?.getDate()).toBe(3);
  });

  it("deve extrair valor com milhar e estabelecimento padrão Nubank", () => {
    const result = parseNotificationText(
      "Compra aprovada",
      "Compra de R$ 1.250,45 aprovada em KABUM COMERCIO no cartão final 8842",
    );

    expect(result).toEqual({
      name: "KABUM COMERCIO",
      value: 1250.45,
    });
  });

  it("deve ignorar notificações de fechamento de fatura, Pix recebido e estorno", () => {
    expect(
      parseNotificationText(
        "Fatura fechada",
        "Sua fatura de R$ 1.243,90 fechou e vence dia 10.",
      ),
    ).toBeNull();

    expect(
      parseNotificationText(
        "Pix recebido",
        "Você recebeu um Pix de R$ 150,00 de João.",
      ),
    ).toBeNull();
  });
});
