import { describe, expect, it } from "vitest";
import {
  getClampedDate,
  getStartingInvoicePeriod,
  splitInstallments,
} from "../utils/installmentHelper.js";

describe("installmentHelper", () => {
  describe("getClampedDate", () => {
    it("deve ajustar dia 31 para o último dia de fevereiro em ano comum e bissexto", () => {
      // Mês 1 = Fevereiro (0-indexed)
      const feb2026 = getClampedDate(2026, 1, 31);
      expect(feb2026.getFullYear()).toBe(2026);
      expect(feb2026.getMonth()).toBe(1);
      expect(feb2026.getDate()).toBe(28);

      // Fevereiro de 2028 (29 dias - bissexto)
      const feb2028 = getClampedDate(2028, 1, 31);
      expect(feb2028.getDate()).toBe(29);
    });

    it("deve ajustar dia 31 para dia 30 em meses de 30 dias", () => {
      // Mês 3 = Abril (0-indexed)
      const apr2026 = getClampedDate(2026, 3, 31);
      expect(apr2026.getMonth()).toBe(3);
      expect(apr2026.getDate()).toBe(30);
    });
  });

  describe("getStartingInvoicePeriod", () => {
    it("deve manter a compra na fatura do mês atual quando realizada antes do fechamento", () => {
      // Compra dia 04/12, cartão fecha dia 10
      const purchaseDate = new Date(2026, 11, 4, 12, 0, 0);
      const period = getStartingInvoicePeriod(purchaseDate, 10);

      expect(period).toEqual({ month: 12, year: 2026 });
    });

    it("deve jogar a compra para o mês seguinte quando realizada no dia ou após o fechamento", () => {
      // Compra dia 10/11, cartão fecha dia 10
      const purchaseDate = new Date(2026, 10, 10, 12, 0, 0);
      const period = getStartingInvoicePeriod(purchaseDate, 10);

      expect(period).toEqual({ month: 12, year: 2026 });
    });

    it("deve virar o ano corretamente quando a compra ocorre após o fechamento de dezembro", () => {
      // Compra dia 15/12/2026, cartão fecha dia 10 -> Fatura 01/2027
      const purchaseDate = new Date(2026, 11, 15, 12, 0, 0);
      const period = getStartingInvoicePeriod(purchaseDate, 10);

      expect(period).toEqual({ month: 1, year: 2027 });
    });
  });

  describe("splitInstallments", () => {
    it("deve dividir valores exatos e ajustar diferença de centavos na primeira parcela", () => {
      expect(splitInstallments(300, 3)).toEqual([100, 100, 100]);
      expect(splitInstallments(100, 3)).toEqual([33.34, 33.33, 33.33]);
    });
  });
});
