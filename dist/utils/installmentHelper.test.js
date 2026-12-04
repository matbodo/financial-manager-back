"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const installmentHelper_js_1 = require("./installmentHelper.js");
(0, vitest_1.describe)("installmentHelper", () => {
    (0, vitest_1.describe)("getClampedDate", () => {
        (0, vitest_1.it)("deve ajustar dia 31 para o último dia de fevereiro em ano comum e bissexto", () => {
            // Mês 1 = Fevereiro (0-indexed)
            const feb2026 = (0, installmentHelper_js_1.getClampedDate)(2026, 1, 31);
            (0, vitest_1.expect)(feb2026.getFullYear()).toBe(2026);
            (0, vitest_1.expect)(feb2026.getMonth()).toBe(1);
            (0, vitest_1.expect)(feb2026.getDate()).toBe(28);
            // Fevereiro de 2028 (29 dias - bissexto)
            const feb2028 = (0, installmentHelper_js_1.getClampedDate)(2028, 1, 31);
            (0, vitest_1.expect)(feb2028.getDate()).toBe(29);
        });
        (0, vitest_1.it)("deve ajustar dia 31 para dia 30 em meses de 30 dias", () => {
            // Mês 3 = Abril (0-indexed)
            const apr2026 = (0, installmentHelper_js_1.getClampedDate)(2026, 3, 31);
            (0, vitest_1.expect)(apr2026.getMonth()).toBe(3);
            (0, vitest_1.expect)(apr2026.getDate()).toBe(30);
        });
    });
    (0, vitest_1.describe)("getStartingInvoicePeriod", () => {
        (0, vitest_1.it)("deve manter a compra na fatura do mês atual quando realizada antes do fechamento", () => {
            // Compra dia 04/12, cartão fecha dia 10
            const purchaseDate = new Date(2026, 11, 4, 12, 0, 0);
            const period = (0, installmentHelper_js_1.getStartingInvoicePeriod)(purchaseDate, 10);
            (0, vitest_1.expect)(period).toEqual({ month: 12, year: 2026 });
        });
        (0, vitest_1.it)("deve jogar a compra para o mês seguinte quando realizada no dia ou após o fechamento", () => {
            // Compra dia 10/11, cartão fecha dia 10
            const purchaseDate = new Date(2026, 10, 10, 12, 0, 0);
            const period = (0, installmentHelper_js_1.getStartingInvoicePeriod)(purchaseDate, 10);
            (0, vitest_1.expect)(period).toEqual({ month: 12, year: 2026 });
        });
        (0, vitest_1.it)("deve virar o ano corretamente quando a compra ocorre após o fechamento de dezembro", () => {
            // Compra dia 15/12/2026, cartão fecha dia 10 -> Fatura 01/2027
            const purchaseDate = new Date(2026, 11, 15, 12, 0, 0);
            const period = (0, installmentHelper_js_1.getStartingInvoicePeriod)(purchaseDate, 10);
            (0, vitest_1.expect)(period).toEqual({ month: 1, year: 2027 });
        });
    });
    (0, vitest_1.describe)("splitInstallments", () => {
        (0, vitest_1.it)("deve dividir valores exatos e ajustar diferença de centavos na primeira parcela", () => {
            (0, vitest_1.expect)((0, installmentHelper_js_1.splitInstallments)(300, 3)).toEqual([100, 100, 100]);
            (0, vitest_1.expect)((0, installmentHelper_js_1.splitInstallments)(100, 3)).toEqual([33.34, 33.33, 33.33]);
        });
    });
});
