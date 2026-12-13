import assert from "node:assert/strict";
import test from "node:test";
import { decryptLetter, encryptLetter } from "../lib/encryption";

test("letter encryption round trips and uses non-readable ciphertext", () => {
  process.env.LETTER_MASTER_KEY = "test-master-key";
  const plaintext = "Dear future me,\nPlease remember this.";
  const envelope = encryptLetter(plaintext);
  assert.equal(decryptLetter(envelope.encryptedBody, envelope.encryptedDataKey), plaintext);
  assert.notEqual(JSON.stringify(envelope.encryptedBody), plaintext);
  assert.doesNotMatch(JSON.stringify(envelope.encryptedBody), /Dear future me/);
});

test("a second encryption produces a different ciphertext", () => {
  process.env.LETTER_MASTER_KEY = "test-master-key";
  const first = encryptLetter("the same words");
  const second = encryptLetter("the same words");
  assert.notEqual(first.encryptedBody.ciphertext, second.encryptedBody.ciphertext);
});
