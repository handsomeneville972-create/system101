/**
 * Next.js instrumentation hook. Runs once when a server instance boots.
 * Fails fast when required encryption or payment configuration is missing.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { assertEncryptionKey } = await import("./lib/crypto");
  assertEncryptionKey();
  const { assertPaymentConfig } = await import("./lib/paystack");
  assertPaymentConfig();
}
