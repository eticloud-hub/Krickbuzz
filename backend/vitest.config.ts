import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    exclude: ["**/node_modules/**", "**/integration/**", "**/load/**"],
    env: {
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://test:test@localhost:5432/krickbuzz_test",
      JWT_SECRET: "test-jwt-secret-must-be-at-least-32-chars-long",
      ADMIN_EMAIL: "admin@test.local",
      ADMIN_PASSWORD: "TestAdminPassword123!",
      REDIS_URL: "",
      ENABLE_SIMULATOR: "false",
      ENABLE_LIVE_SYNC: "false",
      GEMINI_API_KEY: "",
    },
  },
});
