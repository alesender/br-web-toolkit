# br-web-toolkit

Lightweight, zero-dependency TypeScript utilities for everyday Brazilian web integrations:

- Static Pix BR Code (EMV QRCPS-MPM) payload generation with CRC16-CCITT checksums.
- CPF and CNPJ validation and formatting, including support for the 2026 alphanumeric CNPJ standard (IN RFB 2229/2024).
- HMAC-SHA256 webhook signature verification built on the standard Web Crypto API (works in Node 18+, Bun, Deno, Cloudflare Workers, and browsers).

## Why this exists

Most Brazilian validation and Pix packages on npm either pull in outdated Node-only crypto dependencies, break on edge runtimes, or reject the new 2026 alphanumeric CNPJ format (`[0-9A-Z]{12}[0-9]{2}`). This library keeps all three primitives in one small, strictly typed ESM package with zero runtime dependencies.

## Usage

### Pix static payload (copy and paste / QR Code)

```ts
import { createStaticPixPayload } from "br-web-toolkit";

const payload = createStaticPixPayload({
  key: "pagamentos@exemplo.com.br",
  merchantName: "Padaria Central",
  merchantCity: "Sao Paulo",
  amount: 49.9,
  txid: "PEDIDO1042",
});
```

### CPF and CNPJ validation (numeric and 2026 alphanumeric)

```ts
import { isValidCpf, isValidCnpj, formatCnpj } from "br-web-toolkit";

isValidCpf("529.982.247-25"); // true
isValidCnpj("11.222.333/0001-81"); // true
isValidCnpj("12.ABC.345/01DE-35"); // true (IN RFB 2229/2024 alphanumeric rule)
formatCnpj("12ABC34501DE35"); // "12.ABC.345/01DE-35"
```

### Webhook HMAC-SHA256 signature check

```ts
import { verifyWebhookSignature } from "br-web-toolkit";

const ok = await verifyWebhookSignature({
  payload: rawRequestBody,
  secret: process.env.WEBHOOK_SECRET ?? "",
  signature: request.headers.get("x-hub-signature-256") ?? "",
});
```

## Development

```bash
npm install
npm run build
npm test
```

## Resumo em portugues

Biblioteca TypeScript sem dependencias externas para integracoes web no Brasil: geracao de payload Pix estatico (BR Code EMV com CRC16-CCITT), validacao e formatacao de CPF e CNPJ (incluindo o novo padrao de CNPJ alfanumerico da Receita Federal IN RFB 2229/2024) e verificacao de assinatura HMAC-SHA256 para webhooks via Web Crypto API.

## Roadmap

- Dynamic Pix payload parser (`parsePixPayload`) for decoding incoming BR Code strings.
- Boleto febaban 44-digit barcode and 47-digit linha digitavel validation.
- Published npm package with provenance attestations via GitHub Actions.

## License

MIT
