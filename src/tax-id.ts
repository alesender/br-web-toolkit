const CPF_WEIGHTS_1 = [10, 9, 8, 7, 6, 5, 4, 3, 2] as const;
const CPF_WEIGHTS_2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2] as const;
const CNPJ_WEIGHTS_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] as const;
const CNPJ_WEIGHTS_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] as const;

export function stripFormatting(input: string): string {
  return input.replace(/[\s.\-/]/g, "").toUpperCase();
}

export function isValidCpf(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  const calcDigit = (weights: readonly number[]): number => {
    let sum = 0;
    for (let i = 0; i < weights.length; i++) {
      sum += Number(digits[i]) * (weights[i] ?? 0);
    }
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };

  const d1 = calcDigit(CPF_WEIGHTS_1);
  if (d1 !== Number(digits[9])) return false;

  const d2 = calcDigit(CPF_WEIGHTS_2);
  return d2 === Number(digits[10]);
}

/**
 * Validates traditional numeric CNPJs and 2026 alphanumeric CNPJs
 * per Receita Federal IN RFB 2229/2024 (ASCII code minus 48 before modulo-11).
 */
export function isValidCnpj(raw: string): boolean {
  const clean = stripFormatting(raw);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(clean)) return false;
  if (/^([0-9A-Z])\1{13}$/.test(clean)) return false;

  const charValue = (ch: string): number => ch.charCodeAt(0) - 48;

  const calcDigit = (weights: readonly number[]): number => {
    let sum = 0;
    for (let i = 0; i < weights.length; i++) {
      const ch = clean[i];
      if (!ch) return -1;
      sum += charValue(ch) * (weights[i] ?? 0);
    }
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };

  const d1 = calcDigit(CNPJ_WEIGHTS_1);
  if (d1 !== Number(clean[12])) return false;

  const d2 = calcDigit(CNPJ_WEIGHTS_2);
  return d2 === Number(clean[13]);
}

export function formatCpf(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 11) {
    throw new Error("Expected 11 numeric digits for CPF formatting.");
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

export function formatCnpj(raw: string): string {
  const clean = stripFormatting(raw);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(clean)) {
    throw new Error("Expected 12 alphanumeric characters plus 2 check digits for CNPJ formatting.");
  }
  return `${clean.slice(0, 2)}.${clean.slice(2, 5)}.${clean.slice(5, 8)}/${clean.slice(8, 12)}-${clean.slice(12, 14)}`;
}
