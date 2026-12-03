"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseNotificationText = parseNotificationText;
const IGNORED_KEYWORDS = [
    "fatura fechada",
    "fatura disponível",
    "pagamento recebido",
    "pagamento da fatura",
    "pix recebido",
    "transferência recebida",
    "estorno",
    "compra negada",
    "compra recusada",
    "limite disponível",
];
function parseBrazilianAmoun(raw) {
    const cleaned = raw
        .replace(/[^\d,]/g, "")
        .replace(",", ".")
        .trim();
    return Number(cleaned);
}
function parseNotificationText(title, text) {
    const fullMessage = `${title} ${text}`.replace(/\s+/g, " ").trim();
    const lowerMessage = fullMessage.toLowerCase();
    if (IGNORED_KEYWORDS.some((keyword) => lowerMessage.includes(keyword))) {
        return null;
    }
    const amountMatch = fullMessage.match(/R\$\s*(\d{1,3}(?:\.\d{3})*,\d{2})/);
    if (!amountMatch?.[1]) {
        return null;
    }
    const value = parseBrazilianAmoun(amountMatch[1]);
    if (Number.isNaN(value) || value <= 0) {
        return null;
    }
    const merchantMatch = fullMessage.match(/(?:aprovada\s+|gastou\s+R\$\s*[\d.,]+\s+)(?:em|no|na)\s+(.+?)(?=\s+(?:no\s+cart[ãa]o|com\s+o\s+cart[ãa]o|cart[ãa]o\s+final|final\s+\d{4}|[àa]s\s+\d{2}:\d{2})|[.!]|$)/i);
    const fallbackMatch = fullMessage.match(/(?:\bem\b|\bno\b|\bna\b|-)\s+([A-Z0-9À-Ú*.\s-]{2,40})/i);
    const rawName = (merchantMatch?.[1] ?? fallbackMatch?.[1] ?? "").trim();
    if (!rawName) {
        return null;
    }
    return {
        name: rawName,
        value: Number(value.toFixed(2)),
    };
}
