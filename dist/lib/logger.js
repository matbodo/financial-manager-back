"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.httpLogger = exports.logger = void 0;
const pino_1 = __importDefault(require("pino"));
const pino_http_1 = require("pino-http");
const isTest = process.env.NODE_ENV === "test";
const isDev = process.env.NODE_ENV === "development";
exports.logger = (0, pino_1.default)({
    level: isTest ? "silent" : (process.env.LOG_LEVEL ?? "info"),
    redact: {
        paths: ["req.headers.authorization", "req.body.password"],
        censor: "[REDACTED]",
    },
    ...(isDev && {
        transport: {
            target: "pino-pretty",
            options: {
                colorize: true,
                transalateTime: "SYS:HH:MM:ss",
                ignore: "pid,hostname",
            },
        },
    }),
});
exports.httpLogger = (0, pino_http_1.pinoHttp)({
    logger: exports.logger,
    customLogLevel: (_req, res, err) => {
        if (res.statusCode >= 500 || err)
            return "error";
        if (res.statusCode >= 400)
            return "warn";
        return "info";
    },
    customSuccessMessage: (req, res) => {
        return `${req.method} ${req.url} -> ${res.statusCode}`;
    },
});
