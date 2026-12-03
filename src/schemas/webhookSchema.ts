import { z } from "zod";

export const webhookNotificationSchema = z.object({
  title: z.string().optional().default(""),
  text: z
    .string()
    .min(1, "O campo 'text' com o corpo da notificação é obrigatório"),
  app: z.string().optional(),
  credit_card_id: z.coerce.number().int().positive().optional(),
  date: z.string().datetime().optional(),
});
