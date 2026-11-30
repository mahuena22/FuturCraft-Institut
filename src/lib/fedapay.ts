// Fedapay payment gateway helper (Benin: MTN MoMo, Moov Money, Visa/Mastercard)
// Docs: https://docs.fedapay.com

const ENV = (process.env.FEDAPAY_ENVIRONMENT || "sandbox").toLowerCase();
export const FEDAPAY_BASE_URL =
  ENV === "live" || ENV === "production"
    ? "https://api.fedapay.com/v1"
    : "https://sandbox-api.fedapay.com/v1";

export function fedapayConfigured() {
  return Boolean(process.env.FEDAPAY_SECRET_KEY);
}

export function fedapayHeaders() {
  return {
    Authorization: `Bearer ${process.env.FEDAPAY_SECRET_KEY}`,
    "Content-Type": "application/json",
  };
}

export interface FedapayTransactionInput {
  amount: number;
  description: string;
  callbackUrl: string;
  customer: { firstName: string; lastName: string; email: string; phone: string };
  metadata?: Record<string, string | number>;
}

export async function createFedapayTransaction(input: FedapayTransactionInput) {
  const phone = input.customer.phone.replace(/\D/g, "");
  const body = {
    description: input.description,
    amount: input.amount,
    currency: { iso: "XOF" },
    callback_url: input.callbackUrl,
    customer: {
      firstname: input.customer.firstName,
      lastname: input.customer.lastName,
      email: input.customer.email,
      phone_number: { number: phone, country: "BJ" },
    },
    metadata: input.metadata || {},
  };

  const res = await fetch(`${FEDAPAY_BASE_URL}/transactions`, {
    method: "POST",
    headers: fedapayHeaders(),
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Fedapay error ${res.status}`);
  }
  const tx = data?.["v1/transaction"] || data?.transaction || data;
  const url = tx?.url || tx?.payment_url || data?.url;
  if (!url) throw new Error("Fedapay n'a pas renvoyé d'URL de paiement");
  return { id: tx?.id, reference: tx?.reference, url };
}

export async function getFedapayTransaction(id: string | number) {
  const res = await fetch(`${FEDAPAY_BASE_URL}/transactions/${id}`, {
    headers: fedapayHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || `Fedapay error ${res.status}`);
  return data?.["v1/transaction"] || data?.transaction || data;
}

// Verify webhook signature (HMAC-SHA256)
export function verifyFedapayWebhook(rawBody: string, signature: string | null): boolean {
  const secret = process.env.FEDAPAY_WEBHOOK_SECRET;
  if (!secret) return false; // require secret in production
  if (!signature) return false;
  try {
    const crypto = require("crypto");
    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    // Fedapay may send "sha256=..." or raw hex
    const sig = signature.startsWith("sha256=") ? signature.slice(7) : signature;
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}
