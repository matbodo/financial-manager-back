import path from "node:path";
import { parse as parseCsv } from "csv-parse/sync";
import { parse as parseOfx } from "ofx-js";
import "multer";

export interface ParsedTransaction {
  name: string;
  value: number;
  date: Date;
  external_id?: string;
}

function parseAmount(raw: string | number): number {
  if (typeof raw === "number") return raw;

  let cleaned = raw.trim().replace(/[R$\s]/g, "");

  if (cleaned.includes(",") && cleaned.includes(".")) {
    cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (cleaned.includes(",")) {
    cleaned = cleaned.replace(",", ".");
  }

  return Number(cleaned);
}

function parseFlexibleDate(raw: string): Date {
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

function pickColumn(
  row: Record<string, string>,
  candidates: string[],
): string | undefined {
  const normalizedKeys = Object.keys(row).reduce<Record<string, string>>(
    (acc, key) => {
      acc[key.trim().toLowerCase()] = key;
      return acc;
    },
    {},
  );

  for (const candidate of candidates) {
    const originalKey = normalizedKeys[candidate];
    if (originalKey && row[originalKey] !== undefined) {
      return row[originalKey];
    }
  }

  return undefined;
}

function parseCsvBuffer(buffer: Buffer): ParsedTransaction[] {
  const content = buffer.toString("utf-8").replace(/^\uFEFF/, "");
  const firstLine = content.split(/\r?\n/)[0] ?? "";
  const delimiter = firstLine.includes(";") ? ";" : ",";

  const records = parseCsv(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    delimiter,
  }) as Record<string, string>[];

  const transactions: ParsedTransaction[] = [];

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

    if (!rawName || !rawValue || !rawDate) continue;

    const numericValue = parseAmount(rawValue);

    if (Number.isNaN(numericValue) || numericValue <= 0) continue;

    transactions.push({
      name: rawName.trim(),
      value: Number(numericValue.toFixed(2)),
      date: parseFlexibleDate(rawDate),
    });
  }

  return transactions;
}

async function parseOfxBuffer(buffer: Buffer): Promise<ParsedTransaction[]> {
  const content = buffer.toString("utf-8");
  const data = await parseOfx(content);

  const rawList =
    data?.OFX?.CREDITCARDMSGSRSV1?.CCSTMTTRNRS?.CCSTMTRS?.BANKTRANLIST
      ?.STMTTRN ??
    data?.OFX?.BANKMSGSRSV1?.STMTTRNRS?.STMTRS?.BANKTRANLIST?.STMTTRN ??
    [];

  const list = Array.isArray(rawList) ? rawList : [rawList];
  const transactions: ParsedTransaction[] = [];

  for (const item of list) {
    if (!item?.TRNAMT || !item?.DTPOSTED) continue;

    const numericValue = parseAmount(String(item.TRNAMT));
    const description = String(
      item.MEMO || item.NAME || "Compra no cartão",
    ).trim();

    if (Number.isNaN(numericValue) || numericValue >= 0) continue;

    transactions.push({
      name: description,
      value: Number(Math.abs(numericValue).toFixed(2)),
      date: parseFlexibleDate(String(item.DTPOSTED)),
      ...(item.FITID && { external_id: String(item.FITID).trim() }),
    });
  }

  return transactions;
}

export async function parseStatementFile(
  file: Express.Multer.File,
): Promise<ParsedTransaction[]> {
  const ext = path.extname(file.originalname).toLowerCase();

  if (ext === ".csv") {
    return parseCsvBuffer(file.buffer);
  }

  if (ext === ".ofx") {
    return parseOfxBuffer(file.buffer);
  }

  throw new Error("Formato de arquivo não suportado. Utilize .csv ou .ofx");
}
