"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.apiKeyMiddleware = apiKeyMiddleware;
const UserController_js_1 = require("../controllers/UserController.js");
const server_js_1 = require("../server.js");
async function apiKeyMiddleware(req, res, next) {
    try {
        const rawKey = req.header("x-api-key")?.trim();
        if (!rawKey) {
            return res
                .status(401)
                .json({ message: "Header x-api-key não informado" });
        }
        const hashedKey = (0, UserController_js_1.hashApiKey)(rawKey);
        const user = await server_js_1.prisma.user.findUnique({
            where: { api_key_hash: hashedKey },
            select: { id: true, email: true },
        });
        if (!user) {
            return res.status(401).json({ message: "API Key inválida ou revogada" });
        }
        req.user = { id: user.id, email: user.email ?? "" };
        return next();
    }
    catch (error) {
        console.error();
        return res.status(500).json({ message: "Erro interno ao validar API Key" });
    }
}
