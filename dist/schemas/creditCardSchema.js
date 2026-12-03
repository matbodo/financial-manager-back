"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateCreditCardSchema = exports.createCreditCardSchema = void 0;
const zod_1 = require("zod");
exports.createCreditCardSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, "O nome do cartão é obrigatório"),
    limit: zod_1.z.coerce.number().positive("O limite deve ser maior que zero"),
    closing_day: zod_1.z.coerce
        .number()
        .int()
        .min(1, "O dia de fecho deve estar entre 1 e 31")
        .max(31, "O dia de fecho deve estar entre 1 e 31"),
    due_day: zod_1.z.coerce
        .number()
        .int()
        .min(1, "O dia de vencimento deve estar entre 1 e 31")
        .max(31, "O dia de vencimento deve estar entre 1 e 31"),
    color: zod_1.z
        .string()
        .regex(/^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/, "Cor hexadecimal inválida")
        .optional(),
    account_id: zod_1.z.coerce.number().int().positive().nullable().optional(),
});
exports.updateCreditCardSchema = exports.createCreditCardSchema.partial();
