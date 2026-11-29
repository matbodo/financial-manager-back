import { z } from "zod";

export const CAPTURE_METHODS = [
  "MANUAL",
  "STATEMENT_IMPORT",
  "NOTIFICATION_WEBHOOK",
  "EMAIL_FORWARD",
] as const;

export const updateCapturePreferenceSchema = z.object({
  capture_method: z.enum(CAPTURE_METHODS, {
    message:
      "Método inválido. Escolha entre: MANUAL, STATEMENT_IMPORT, NOTIFICATION_WEBHOOK ou EMAIL_FORWARD",
  }),
});
