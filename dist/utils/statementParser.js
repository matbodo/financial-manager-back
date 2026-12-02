"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseStatementFile = parseStatementFile;
const node_path_1 = __importDefault(require("node:path"));
const sync_1 = require("csv-parse/sync");
const ofx_js_1 = require("ofx-js");
require("multer");
function parseAmount(raw) {
    if (typeof raw === "number")
        return raw;
    let cleaned = raw.trim().replace(/[R$\s]/g, "");
    if (cleaned.includes(",") && cleaned.includes(".")) {
        cleaned = cleaned.replace(/\./g, "").replace(",", ".");
    }
    else if (cleaned.includes(",")) {
        cleaned = cleaned.replace(",", ".");
    }
    return Number(cleaned);
}
function parseFlexibleDate(raw) {
    const value = raw.trim();
    const brMatch = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (brMatch) {
        const [, day, month, year] = brMatch;
        return new Date(Number(year), Number(month) - 1, Number(day), 12, 0, 0);
    }
    const ofxMatch = value.match(/^(\d{4})(\d{2})(\d{2})/);
    if (ofxMatch) {
        const [, year, month, day] = ofxMatch;
        return new Date(Number(year), Number(month) - 1, Number(day), 12, 0, 0);
    }
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}
function pickColumn(row, candidates) {
    const normalizedKeys = Object.keys(row).reduce((acc, key) => {
        acc[key.trim().toLowerCase()] = key;
        return acc;
    }, {});
    for (const candidate of candidates) {
        const originalKey = normalizedKeys[candidate];
        if (originalKey && row[originalKey] !== undefined) {
            return row[originalKey];
        }
    }
    return undefined;
}
function parseCsvBuffer(buffer) {
    const content = buffer.toString("utf-8").replace(/^\uFEFF/, "");
    const firstLine = content.split(/\r?\n/)[0] ?? "";
    const delimiter = firstLine.includes(";") ? ";" : ",";
    const records = (0, sync_1.parse)(content, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        delimiter,
    });
    const transactions = [];
    for (const row of records) {
        const rawName = pickColumn(row, [
            "title",
            "descricao",
            "descrição",
            "estabelecimento",
            "historico",
            "histórico",
            "lancamento",
            "lançamento",
            "name",
        ]);
        const rawValue = pickColumn(row, ["amount", "valor", "value"]);
        const rawDate = pickColumn(row, ["date", "data", "data compra"]);
        if (!rawName || !rawValue || !rawDate)
            continue;
        const numericValue = parseAmount(rawValue);
        if (Number.isNaN(numericValue) || numericValue <= 0)
            continue;
        transactions.push({
            name: rawName.trim(),
            value: Number(numericValue.toFixed(2)),
            date: parseFlexibleDate(rawDate),
        });
    }
    return transactions;
}
async function parseOfxBuffer(buffer) {
    const content = buffer.toString("utf-8");
    const data = await (0, ofx_js_1.parse)(content);
    const rawList = data?.OFX?.CREDITCARDMSGSRSV1?.CCSTMTTRNRS?.CCSTMTRS?.BANKTRANLIST
        ?.STMTTRN ??
        data?.OFX?.BANKMSGSRSV1?.STMTTRNRS?.STMTRS?.BANKTRANLIST?.STMTTRN ??
        [];
    const list = Array.isArray(rawList) ? rawList : [rawList];
    const transactions = [];
    for (const item of list) {
        if (!item?.TRNAMT || !item?.DTPOSTED)
            continue;
        const numericValue = parseAmount(String(item.TRNAMT));
        const description = String(item.MEMO || item.NAME || "Compra no cartão").trim();
        if (Number.isNaN(numericValue) || numericValue >= 0)
            continue;
        transactions.push({
            name: description,
            value: Number(Math.abs(numericValue).toFixed(2)),
            date: parseFlexibleDate(String(item.DTPOSTED)),
            ...(item.FITID && { external_id: String(item.FITID).trim() }),
        });
    }
    return transactions;
}
async function parseStatementFile(file) {
    const ext = node_path_1.default.extname(file.originalname).toLowerCase();
    if (ext === ".csv") {
        return parseCsvBuffer(file.buffer);
    }
    if (ext === ".ofx") {
        return parseOfxBuffer(file.buffer);
    }
    throw new Error("Formato de arquivo não suportado. Utilize .csv ou .ofx");
}
