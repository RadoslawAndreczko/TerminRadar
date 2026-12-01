import "server-only";

const ALGORITHM = "aes-256-gcm";
const KEY = process.env.SESSION_ENCRYPTION_KEY;

function getKey() {
  if (!KEY) throw new Error("SESSION_ENCRYPTION_KEY is not set");
  return Buffer.from(KEY, "base64");
}

export async function encryptSession(data: string): Promise<string> {
  const { createCipheriv, randomBytes } = await import("crypto");
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(data, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export async function decryptSession(encrypted: string): Promise<string> {
  const { createDecipheriv } = await import("crypto");
  const buf = Buffer.from(encrypted, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const data = buf.subarray(28);
  const decipher = createDecipheriv(ALGORITHM, getKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
