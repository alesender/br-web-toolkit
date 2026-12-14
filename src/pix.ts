export interface StaticPixOptions {
  key: string;
  merchantName: string;
  merchantCity: string;
  amount?: number;
  txid?: string;
  description?: string;
}

function tlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return `${id}${len}${value}`;
}

function normalizeAsciiText(value: string, maxLength: number): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .trim()
    .slice(0, maxLength);
}

/**
 * Computes CRC16-CCITT (polynomial 0x1021, initial value 0xFFFF)
 * as specified by Banco Central do Brasil for EMV BR Code payloads.
 */
export function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Builds a static Pix copy-and-paste (BR Code EMV QRCPS-MPM) string.
 */
export function createStaticPixPayload(options: StaticPixOptions): string {
  const key = options.key.trim();
  if (!key) {
    throw new Error("Pix key cannot be empty.");
  }

  const merchantName = normalizeAsciiText(options.merchantName, 25);
  if (!merchantName) {
    throw new Error("Merchant name must contain at least one alphanumeric character.");
  }

  const merchantCity = normalizeAsciiText(options.merchantCity, 15);
  if (!merchantCity) {
    throw new Error("Merchant city must contain at least one alphanumeric character.");
  }

  const rawTxid = options.txid?.trim() ?? "***";
  if (rawTxid !== "***" && !/^[a-zA-Z0-9]{1,25}$/.test(rawTxid)) {
    throw new Error("Static Pix txid must be '***' or 1 to 25 alphanumeric characters.");
  }

  let accountInfo = tlv("00", "br.gov.bcb.pix") + tlv("01", key);
  if (options.description) {
    const cleanDesc = normalizeAsciiText(options.description, 40);
    if (cleanDesc) {
      accountInfo += tlv("02", cleanDesc);
    }
  }

  const parts: string[] = [
    tlv("00", "01"),
    tlv("26", accountInfo),
    tlv("52", "0000"),
    tlv("53", "986"),
  ];

  if (options.amount !== undefined) {
    if (!Number.isFinite(options.amount) || options.amount <= 0) {
      throw new Error("Pix amount must be a positive finite number when provided.");
    }
    parts.push(tlv("54", options.amount.toFixed(2)));
  }

  parts.push(
    tlv("58", "BR"),
    tlv("59", merchantName),
    tlv("60", merchantCity),
    tlv("62", tlv("05", rawTxid))
  );

  const withoutCrc = parts.join("") + "6304";
  return withoutCrc + crc16Ccitt(withoutCrc);
}
