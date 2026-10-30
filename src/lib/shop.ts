// Shared, browser-safe helpers for shop data. No prices anywhere.

export const SHOP_WHATSAPP = "9001455177";

export type Role = "customer" | "painter";
export const ROLE_KEY = "vinayak_role";

/** Convert an Indian mobile number to E.164 (+91XXXXXXXXXX). Returns null if invalid. */
export function normalizeIndianPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  let local = digits;
  if (local.length === 12 && local.startsWith("91")) local = local.slice(2);
  else if (local.length === 11 && local.startsWith("0")) local = local.slice(1);
  if (!/^[6-9]\d{9}$/.test(local)) return null;
  return `+91${local}`;
}

export function whatsappNumber(raw: string = SHOP_WHATSAPP): string {
  const e164 = normalizeIndianPhone(raw);
  return e164 ? e164.slice(1) : raw.replace(/\D/g, "");
}

export function buildProductEnquiryMessage(opts: {
  productName: string;
  brand?: string | null | undefined;
  variant?: string | null | undefined;
  role?: Role | null | undefined;
}): string {
  const lines = ["Namaste! Mujhe is product ka rate aur jaankari chahiye:", `Product: ${opts.productName}`];
  if (opts.brand) lines.push(`Brand: ${opts.brand}`);
  if (opts.variant) lines.push(`Variant: ${opts.variant}`);
  if (opts.role === "painter") lines.push("(Main painter hoon)");
  return lines.join("\n");
}

export function whatsappLink(message: string, number: string | undefined = SHOP_WHATSAPP): string {
  return `https://wa.me/${whatsappNumber(number)}?text=${encodeURIComponent(message)}`;
}

export function productEnquiryLink(opts: {
  productName: string;
  brand?: string | null | undefined;
  variant?: string | null | undefined;
  role?: Role | null | undefined;
  number?: string | undefined;
}): string {
  return whatsappLink(buildProductEnquiryMessage(opts), opts.number);
}

export function telLink(number: string): string {
  const e164 = normalizeIndianPhone(number);
  return `tel:${e164 ?? number}`;
}

export const AVAILABILITY: Record<string, { label: string; tone: "success" | "warning" | "muted" | "navy" }> = {
  in_stock: { label: "Stock mein uplabdh", tone: "success" },
  limited: { label: "Seemit stock", tone: "warning" },
  on_order: { label: "Order par uplabdh", tone: "navy" },
  out_of_stock: { label: "Abhi uplabdh nahi", tone: "muted" },
};

/** Stored image paths are either app-relative (/images/..), absolute URLs, or storage keys. */
export function imageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("/") || path.startsWith("http")) return path;
  return `/api/public/img/${path}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function formatTime(hhmm: string): string {
  const [h = NaN, m = 0] = hhmm.split(":").map(Number);
  if (Number.isNaN(h)) return hhmm;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m || 0).padStart(2, "0")} ${suffix}`;
}

export function getStoredRole(): Role | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(ROLE_KEY);
  return v === "customer" || v === "painter" ? v : null;
}
