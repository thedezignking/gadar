import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

function signature(value: string) {
  const secret = process.env.AUTH_RECOVERY_SECRET;
  if (!secret || secret.length < 32)
    throw new Error("Recovery secret is not configured");
  return createHmac("sha256", secret).update(value).digest("hex");
}
export function recoveryProof(token: string) {
  const payload = `${Date.now() + 600_000}.${createHash("sha256").update(token).digest("hex")}`;
  return `${payload}.${signature(payload)}`;
}
export function validRecoveryProof(proof: string | undefined, token: string) {
  if (!proof) return false;
  const [expiry, hash, mac] = proof.split(".");
  if (
    proof.split(".").length !== 3 ||
    !expiry ||
    !hash ||
    !mac ||
    !Number.isFinite(Number(expiry)) ||
    Number(expiry) < Date.now()
  )
    return false;
  const expectedHash = createHash("sha256").update(token).digest("hex");
  const expected = signature(`${expiry}.${hash}`);
  return (
    hash === expectedHash &&
    mac.length === expected.length &&
    timingSafeEqual(Buffer.from(mac), Buffer.from(expected))
  );
}
