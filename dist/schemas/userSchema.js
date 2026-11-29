"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateCapturePreferenceSchema = exports.CAPTURE_METHODS = void 0;
const zod_1 = require("zod");
exports.CAPTURE_METHODS = [
    "MANUAL",
    "STATEMENT_IMPORT",
    "NOTIFICATION_WEBHOOK",
    "EMAIL_FORWARD",
];
exports.updateCapturePreferenceSchema = zod_1.z.object({
    capture_method: zod_1.z.enum(exports.CAPTURE_METHODS, {
        message: "Método inválido. Escolha entre: MANUAL, STATEMENT_IMPORT, NOTIFICATION_WEBHOOK ou EMAIL_FORWARD",
    }),
});
