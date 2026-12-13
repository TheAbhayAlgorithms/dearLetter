import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

export type EncryptedEnvelope = {
  ciphertext: string;
  iv: string;
  authTag: string;
};

export function masterKey(): Buffer {
  const secret = process.env.LETTER_MASTER_KEY;
  if (!secret) throw new Error("LETTER_MASTER_KEY is required");
  return scryptSync(secret, "dear-later-letter-key", 32);
}

export function encryptLetter(plaintext: string): {
  encryptedBody: EncryptedEnvelope;
  encryptedDataKey: EncryptedEnvelope;
  dataKey: Buffer;
} {
  const dataKey = randomBytes(32);
  const keyEnvelope = encryptWithKey(dataKey.toString("base64"), masterKey());
  return {
    encryptedBody: encryptWithKey(plaintext, dataKey),
    encryptedDataKey: keyEnvelope,
    dataKey,
  };
}

export function decryptLetter(
  encryptedBody: EncryptedEnvelope,
  encryptedDataKey: EncryptedEnvelope,
): string {
  const dataKeyBase64 = decryptWithKey(encryptedDataKey, masterKey());
  return decryptWithKey(encryptedBody, Buffer.from(dataKeyBase64, "base64"));
}

function encryptWithKey(
  plaintext: string,
  key: Buffer,
): EncryptedEnvelope {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return {
    ciphertext: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
  };
}

function decryptWithKey(envelope: EncryptedEnvelope, key: Buffer): string {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(envelope.iv, "base64"),
  );
  decipher.setAuthTag(Buffer.from(envelope.authTag, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}
