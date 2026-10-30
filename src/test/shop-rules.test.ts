import { describe, expect, it } from "vitest";
import { buildProductEnquiryMessage, normalizeIndianPhone, productEnquiryLink } from "@/lib/shop";

describe("Enquire for Price WhatsApp link", () => {
  it("opens WhatsApp chat with 9001455177", () => {
    const url = productEnquiryLink({ productName: "PU Wood Polish", brand: "Acme" });
    expect(url.startsWith("https://wa.me/919001455177?text=")).toBe(true);
  });

  it("prefills the product name and brand", () => {
    const msg = buildProductEnquiryMessage({ productName: "PU Wood Polish", brand: "Acme" });
    expect(msg).toContain("Product: PU Wood Polish");
    expect(msg).toContain("Brand: Acme");
  });

  it("never includes a price in the message", () => {
    const msg = buildProductEnquiryMessage({ productName: "Tap", brand: "X", variant: "1 L", role: "painter" });
    expect(msg).not.toMatch(/₹|rs\.?\s*\d|price:/i);
  });
});

describe("Owner mobile normalisation", () => {
  it("accepts the registered owner number in common formats", () => {
    expect(normalizeIndianPhone("9001455177")).toBe("+919001455177");
    expect(normalizeIndianPhone("+91 90014 55177")).toBe("+919001455177");
    expect(normalizeIndianPhone("09001455177")).toBe("+919001455177");
  });

  it("rejects invalid numbers", () => {
    expect(normalizeIndianPhone("12345")).toBeNull();
    expect(normalizeIndianPhone("1001455177")).toBeNull();
  });
});
