"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadStatementFile = uploadStatementFile;
const node_path_1 = __importDefault(require("node:path"));
const multer_1 = __importDefault(require("multer"));
const ALLOWED_EXTENSIONS = new Set([".csv", ".ofx"]);
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const storage = multer_1.default.memoryStorage();
const upload = (0, multer_1.default)({
    storage,
    limits: {
        fileSize: MAX_FILE_SIZE,
    },
    fileFilter: (_req, file, cb) => {
        const ext = node_path_1.default.extname(file.originalname).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext)) {
            cb(new Error("Formato inválido. Envie apenas arquivos .csv ou .ofx"));
            return;
        }
        cb(null, true);
    },
});
function uploadStatementFile(req, res, next) {
    const singleUpload = upload.single("file");
    singleUpload(req, res, (err) => {
        if (err instanceof multer_1.default.MulterError) {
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
