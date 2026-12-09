import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    env: {
      NODE_ENV: "test",
      JWT_SECRET: "test_jwt_secret_key_gest_api",
    },
    clearMocks: true,
  },
});
