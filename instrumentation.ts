/** Next runs this once per server instance, before it handles requests. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { requireServerEnv } = await import("@/platform/config");
  const { configureLogger } = await import("@/platform/logging");
  const env = requireServerEnv();
  configureLogger({ level: env.LOG_LEVEL, environment: env.APP_ENV });
}
