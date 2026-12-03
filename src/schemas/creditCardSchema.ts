import { z } from "zod";

export const createCreditCardSchema = z.object({
  name: z.string().min(1, "O nome do cartão é obrigatório"),
  limit: z.coerce.number().positive("O limite deve ser maior que zero"),
  closing_day: z.coerce
    .number()
    .int()
    .min(1, "O dia de fecho deve estar entre 1 e 31")
    .max(31, "O dia de fecho deve estar entre 1 e 31"),
  due_day: z.coerce
    .number()
    .int()
    .min(1, "O dia de vencimento deve estar entre 1 e 31")
    .max(31, "O dia de vencimento deve estar entre 1 e 31"),
  color: z
    .string()
    .regex(/^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/, "Cor hexadecimal inválida")
    .optional(),
  account_id: z.coerce.number().int().positive().nullable().optional(),
});

export const updateCreditCardSchema = createCreditCardSchema.partial();
