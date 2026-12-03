"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.webhookNotificationSchema = void 0;
const zod_1 = require("zod");
exports.webhookNotificationSchema = zod_1.z.object({
    title: zod_1.z.string().optional().default(""),
    text: zod_1.z
        .string()
        .min(1, "O campo 'text' com o corpo da notificação é obrigatório"),
    app: zod_1.z.string().optional(),
    credit_card_id: zod_1.z.coerce.number().int().positive().optional(),
    date: zod_1.z.string().datetime().optional(),
});
