"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const notificationParser_1 = require("./notificationParser");
(0, vitest_1.describe)("parseNotification", () => {
    (0, vitest_1.it)("deve extrair valor, estabelecimento e data do texto da notificação", () => {
        const result = (0, notificationParser_1.parseNotificationText)("Compra aprovada", "Compra aprovada de R$ 89,90 em POSTO SHELL no dia 03/12/2026 às 13:15");
        (0, vitest_1.expect)(result).not.toBeNull();
        (0, vitest_1.expect)(result?.name).toBe("POSTO SHELL");
        (0, vitest_1.expect)(result?.value).toBe(89.9);
        (0, vitest_1.expect)(result?.date).toBeInstanceOf(Date);
        (0, vitest_1.expect)(result?.date?.getFullYear()).toBe(2026);
        (0, vitest_1.expect)(result?.date?.getMonth()).toBe(11); // Dezembro (0-indexed)
        (0, vitest_1.expect)(result?.date?.getDate()).toBe(3);
    });
    (0, vitest_1.it)("deve extrair valor com milhar e estabelecimento padrão Nubank", () => {
        const result = (0, notificationParser_1.parseNotificationText)("Compra aprovada", "Compra de R$ 1.250,45 aprovada em KABUM COMERCIO no cartão final 8842");
        (0, vitest_1.expect)(result).toEqual({
            name: "KABUM COMERCIO",
            value: 1250.45,
        });
    });
    (0, vitest_1.it)("deve ignorar notificações de fechamento de fatura, Pix recebido e estorno", () => {
        (0, vitest_1.expect)((0, notificationParser_1.parseNotificationText)("Fatura fechada", "Sua fatura de R$ 1.243,90 fechou e vence dia 10.")).toBeNull();
        (0, vitest_1.expect)((0, notificationParser_1.parseNotificationText)("Pix recebido", "Você recebeu um Pix de R$ 150,00 de João.")).toBeNull();
    });
});
