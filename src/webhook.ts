export interface VerifyWebhookOptions {
  payload: string | Uint8Array;
  secret: string;
  signature: string;
  prefix?: string;
}

function toBytes(input: string | Uint8Array): Uint8Array {
  if (typeof input === "string") {
    return new TextEncoder().encode(input);
  }
  return input;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += (bytes[i] ?? 0).toString(16).padStart(2, "0");
  }
  return out;
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const normA = a.toLowerCase();
  const normB = b.toLowerCase();
  if (normA.length !== normB.length || normA.length === 0) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < normA.length; i++) {
    diff |= normA.charCodeAt(i) ^ normB.charCodeAt(i);
  }
  return diff === 0;
}

export async function computeHmacSha256(
  payload: string | Uint8Array,
  secret: string
): Promise<string> {
  if (!secret) {
    throw new Error("Webhook secret cannot be empty.");
  }
  const keyData = toBytes(secret);
  const msgData = toBytes(payload);
  const cryptoKey = await globalThis.crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuffer = await globalThis.crypto.subtle.sign("HMAC", cryptoKey, msgData);
  return bytesToHex(new Uint8Array(sigBuffer));
}

export async function verifyWebhookSignature(
  options: VerifyWebhookOptions
): Promise<boolean> {
  if (!options.secret || !options.signature) {
    return false;
  }
  const prefix = options.prefix ?? "sha256=";
  const candidate = options.signature.startsWith(prefix)
    ? options.signature.slice(prefix.length).trim()
    : options.signature.trim();

  if (!/^[0-9a-fA-F]{64}$/.test(candidate)) {
    return false;
  }

  const expected = await computeHmacSha256(options.payload, options.secret);
  return timingSafeHexEqual(expected, candidate);
}
