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
function extractDateFromText(text) {
    const dateMatch = text.match(/\b(\d{2})\/(\d{2})(?:\/(\d{2,4}))?(?:\s+(?:[àa]s\s+)?(\d{2}):(\d{2}))?\b/i);
    if (!dateMatch) {
        return undefined;
    }
    const day = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const rawYear = dateMatch[3];
    const hour = dateMatch[4] ? Number(dateMatch[4]) : 12;
    const minute = dateMatch[5] ? Number(dateMatch[5]) : 0;
    if (day < 1 || day > 31 || month < 1 || month > 12) {
        return undefined;
    }
    const currentYear = new Date().getFullYear();
    let year = currentYear;
    if (rawYear) {
        year = rawYear.length === 2 ? 2000 + Number(rawYear) : Number(rawYear);
    }
    const parsed = new Date(year, month - 1, day, hour, minute, 0);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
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
    const extractDate = extractDateFromText(fullMessage);
    const merchantMatch = fullMessage.match(/(?:aprovada\s+|gastou\s+R\$\s*[\d.,]+\s+)(?:em|no|na)\s+(.+?)(?=\s+(?:no\s+cart[ãa]o|com\s+o\s+cart[ãa]o|cart[ãa]o\s+final|final\s+\d{4}|(?:no\s+)?dia\s+\d{2}\/\d{2}|em\s+\d{2}\/\d{2}|[àa]s\s+\d{2}:\d{2})|[.!]|$)/i);
    const fallbackMatch = fullMessage.match(/(?:\bem\b|\bno\b|\bna\b|-)\s+([A-Z0-9À-Ú*.\s-]{2,40}?)(?=\s+(?:no\s+cart[ãa]o|final\s+\d{4}|(?:no\s+)?dia\s+\d{2}\/\d{2}|em\s+\d{2}\/\d{2}|[àa]s\s+\d{2}:\d{2})|[.!]|$)/i);
    const rawName = (merchantMatch?.[1] ?? fallbackMatch?.[1] ?? "").trim();
    if (!rawName) {
        return null;
    }
    return {
        name: rawName,
        value: Number(value.toFixed(2)),
        ...(extractDate ? { date: extractDate } : {}),
    };
}
