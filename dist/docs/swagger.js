"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.swaggerDocument = void 0;
exports.swaggerDocument = {
    openapi: "3.0.3",
    info: {
        title: "GestAPI — Gerenciador Financeiro",
        version: "1.0.0",
        description: "API REST para controle de despesas, contas, cartões de crédito, faturas parceladas, importação de extratos (CSV/OFX) e captura automática via webhook.",
    },
    servers: [
        {
            url: "http://localhost:3000",
            description: "Servidor Local (Desenvolvimento)",
        },
        {
            url: "https://sua-api.onrender.com",
            description: "Servidor de Produção (Render)",
        },
    ],
    tags: [
        {
            name: "Autenticação & Usuário",
            description: "Login, cadastro e gestão de API Key",
        },
        {
            name: "Gastos & Importação",
            description: "Lançamentos manuais e importação CSV/OFX",
        },
        {
            name: "Cartões & Faturas",
            description: "Gestão de cartões e faturas mensais",
        },
        {
            name: "Webhooks",
            description: "Automação de captura via notificações móveis",
        },
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "Token JWT obtido na rota de login",
            },
            apiKeyAuth: {
                type: "apiKey",
                in: "header",
                name: "x-api-key",
                description: "Chave pessoal gerada em POST /usuarios/api-key (ex: gf_live_...)",
            },
        },
        schemas: {
            ErrorResponse: {
                type: "object",
                properties: {
                    message: { type: "string", example: "Mensagem descritiva do erro" },
                },
            },
            Expense: {
                type: "object",
                properties: {
                    id: { type: "integer", example: 24 },
                    name: { type: "string", example: "POSTO SHELL" },
                    value: { type: "string", example: "89.90" },
                    date: { type: "string", format: "date-time" },
                    user_id: { type: "integer", example: 1 },
                    category_id: { type: "integer", nullable: true, example: 3 },
                    account_id: { type: "integer", nullable: true, example: null },
                    invoice_id: { type: "integer", nullable: true, example: 6 },
                    installment_group_id: {
                        type: "string",
                        nullable: true,
                        example: null,
                    },
                    installment_number: {
                        type: "integer",
                        nullable: true,
                        example: null,
                    },
                    total_installments: {
                        type: "integer",
                        nullable: true,
                        example: null,
                    },
                    external_id: {
                        type: "string",
                        nullable: true,
                        example: "wh_7c1886a38a407a89f5d40723",
                    },
                },
            },
        },
    },
    paths: {
        "/login": {
            post: {
                tags: ["Autenticação & Usuário"],
                summary: "Autentica o usuário e retorna o token JWT",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["email", "password"],
                                properties: {
                                    email: {
                                        type: "string",
                                        format: "email",
                                        example: "matheus@email.com",
                                    },
                                    password: {
                                        type: "string",
                                        format: "password",
                                        example: "123456",
                                    },
                                },
                            },
                        },
                    },
                },
                responses: {
                    "200": {
                        description: "Login realizado com sucesso",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        token: { type: "string" },
                                        refreshToken: { type: "string" },
                                    },
                                },
                            },
                        },
                    },
                    "401": {
                        description: "Credenciais inválidas",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ErrorResponse" },
                            },
                        },
                    },
                },
            },
        },
        "/usuarios/api-key": {
            post: {
                tags: ["Autenticação & Usuário"],
                summary: "Gera (ou rotaciona) a API Key pessoal para webhooks",
                security: [{ bearerAuth: [] }],
                responses: {
                    "201": {
                        description: "API Key gerada (exibida apenas uma vez)",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        message: { type: "string" },
                                        api_key: {
                                            type: "string",
                                            example: "gf_live_7248968e39d506ef...",
                                        },
                                        prefix: { type: "string", example: "gf_live_72489..." },
                                    },
                                },
                            },
                        },
                    },
                    "401": { description: "Token JWT ausente ou inválido" },
                },
            },
            delete: {
                tags: ["Autenticação & Usuário"],
                summary: "Revoga a API Key ativa do usuário",
                security: [{ bearerAuth: [] }],
                responses: {
                    "200": { description: "API Key revogada com sucesso" },
                    "401": { description: "Token JWT ausente ou inválido" },
                },
            },
        },
        "/gastos": {
            get: {
                tags: ["Gastos & Importação"],
                summary: "Lista os gastos do usuário autenticado",
                security: [{ bearerAuth: [] }],
                responses: {
                    "200": {
                        description: "Lista de gastos",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "array",
                                    items: { $ref: "#/components/schemas/Expense" },
                                },
                            },
                        },
                    },
                },
            },
            post: {
                tags: ["Gastos & Importação"],
                summary: "Cria um novo gasto manual (à vista ou parcelado no cartão)",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["name", "value", "date"],
                                properties: {
                                    name: { type: "string", example: "Notebook Dell" },
                                    value: { type: "number", example: 3600 },
                                    date: {
                                        type: "string",
                                        format: "date-time",
                                        example: "2026-12-03T12:00:00.000Z",
                                    },
                                    category_id: { type: "integer", example: 2 },
                                    account_id: {
                                        type: "integer",
                                        nullable: true,
                                        example: null,
                                    },
                                    credit_card_id: {
                                        type: "integer",
                                        nullable: true,
                                        example: 1,
                                    },
                                    total_installments: { type: "integer", example: 12 },
                                },
                            },
                        },
                    },
                },
                responses: {
                    "201": { description: "Gasto(s) registrado(s) com sucesso" },
                    "400": { description: "Dados inválidos" },
                },
            },
        },
        "/gastos/importar": {
            post: {
                tags: ["Gastos & Importação"],
                summary: "Importa lançamentos em lote de fatura CSV ou OFX",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "multipart/form-data": {
                            schema: {
                                type: "object",
                                required: ["file", "credit_card_id"],
                                properties: {
                                    file: {
                                        type: "string",
                                        format: "binary",
                                        description: "Arquivo .csv ou .ofx da fatura",
                                    },
                                    credit_card_id: {
                                        type: "integer",
                                        example: 1,
                                        description: "ID do cartão de crédito de destino",
                                    },
                                },
                            },
                        },
                    },
                },
                responses: {
                    "201": {
                        description: "Fatura importada com novos lançamentos",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        message: { type: "string" },
                                        imported_count: { type: "integer", example: 3 },
                                        skipped_duplicates: { type: "integer", example: 0 },
                                        total_imported_amount: { type: "number", example: 243.9 },
                                    },
                                },
                            },
                        },
                    },
                    "200": {
                        description: "Arquivo processado, mas todos os itens já existiam (duplicados)",
                    },
                    "400": { description: "Arquivo ausente ou formato não suportado" },
                },
            },
        },
        "/webhooks/notificacao": {
            post: {
                tags: ["Webhooks"],
                summary: "Recebe notificação push bancária do celular e registra a compra",
                security: [{ apiKeyAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["text"],
                                properties: {
                                    app: { type: "string", example: "com.itau" },
                                    title: { type: "string", example: "Compra aprovada" },
                                    text: {
                                        type: "string",
                                        example: "Compra aprovada de R$ 89,90 em POSTO SHELL no dia 03/12/2026 às 13:15",
                                    },
                                    credit_card_id: { type: "integer", example: 1 },
                                    date: { type: "string", format: "date-time" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    "201": { description: "Gasto registrado automaticamente na fatura" },
                    "200": {
                        description: "Notificação ignorada (não é compra) ou duplicada",
                    },
                    "401": { description: "Header x-api-key inválido ou ausente" },
                },
            },
        },
    },
};
