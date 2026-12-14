import test from "node:test";
import assert from "node:assert/strict";
import {
  isValidCpf,
  isValidCnpj,
  formatCpf,
  formatCnpj,
  crc16Ccitt,
  createStaticPixPayload,
  computeHmacSha256,
  verifyWebhookSignature,
} from "../src/index.ts";

test("CPF validation accepts valid CPFs and rejects repeated or invalid check digits", () => {
  assert.equal(isValidCpf("529.982.247-25"), true);
  assert.equal(isValidCpf("52998224725"), true);
  assert.equal(isValidCpf("111.111.111-11"), false);
  assert.equal(isValidCpf("529.982.247-26"), false);
  assert.equal(formatCpf("52998224725"), "529.982.247-25");
});

test("CNPJ validation supports classic numeric and 2026 alphanumeric CNPJs", () => {
  assert.equal(isValidCnpj("11.222.333/0001-81"), true);
  assert.equal(isValidCnpj("11.222.333/0001-82"), false);
  assert.equal(isValidCnpj("00.000.000/0000-00"), false);
  // Official Receita Federal alphanumeric CNPJ example: 12.ABC.345/01DE-35
  assert.equal(isValidCnpj("12.ABC.345/01DE-35"), true);
  assert.equal(isValidCnpj("12ABC34501DE35"), true);
  assert.equal(isValidCnpj("12.ABC.345/01DE-36"), false);
  assert.equal(formatCnpj("12abc34501de35"), "12.ABC.345/01DE-35");
});

test("Static Pix BR Code payload computes valid EMV TLV and CRC16-CCITT", () => {
  const payload = createStaticPixPayload({
    key: "contato@loja.com.br",
    merchantName: "Café São Bento",
    merchantCity: "São Paulo",
    amount: 25.5,
    txid: "PED123",
  });

  assert.equal(payload.startsWith("00020126"), true);
  assert.equal(payload.includes("br.gov.bcb.pix"), true);
  assert.equal(payload.includes("540525.50"), true);
  assert.equal(payload.includes("5914Cafe Sao Bento"), true);
  assert.equal(payload.includes("6009Sao Paulo"), true);

  const withoutCrcValue = payload.slice(0, -4);
  const crcFromPayload = payload.slice(-4);
  assert.equal(crc16Ccitt(withoutCrcValue), crcFromPayload);
});

test("Webhook HMAC-SHA256 computes and verifies signatures in constant time", async () => {
  const body = JSON.stringify({ event: "payment.paid", amount: 4990 });
  const secret = "whsec_test_9f8a7b6c";
  const digest = await computeHmacSha256(body, secret);

  assert.equal(
    await verifyWebhookSignature({
      payload: body,
      secret,
      signature: `sha256=${digest}`,
    }),
    true
  );

  assert.equal(
    await verifyWebhookSignature({
      payload: body,
      secret: "wrong_secret",
      signature: `sha256=${digest}`,
    }),
    false
  );
});
