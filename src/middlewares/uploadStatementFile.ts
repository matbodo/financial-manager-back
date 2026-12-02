import type { Request, Response, NextFunction } from "express";
import path from "node:path";
import multer from "multer";

const ALLOWED_EXTENSIONS = new Set([".csv", ".ofx"]);
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error("Formato inválido. Envie apenas arquivos .csv ou .ofx"));
      return;
    }

    cb(null, true);
  },
});

export function uploadStatementFile(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const singleUpload = upload.single("file");

  singleUpload(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res
          .status(400)
          .json({ message: "O arquivo excede o limite máximo de 5MB" });
      }
      return res
        .status(400)
        .json({ message: `Erro no upload: ${err.message}` });
    }

    if (err instanceof Error) {
      return res.status(400).json({ message: err.message });
    }

    return next();
  });
}
