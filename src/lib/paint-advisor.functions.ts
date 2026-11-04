import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { CONDITIONS, PAINT_TYPES, SURFACES, estimatePaint, sanitizeEstimateInput, type EstimateInput } from "./paint-estimate";

// Public "Paint Advisor": litres are calculated by plain arithmetic
// (paint-estimate.ts); the AI only explains them and picks matching products
// from this shop's own catalogue. No prices anywhere.

export type AdvisorProduct = { slug: string; name: string; brand: string | null; availability: string; image: string | null; reason: string };
export type AdvisorResult = {
  estimate: ReturnType<typeof estimatePaint>;
  summary: string | null;
  tips: string[];
  products: AdvisorProduct[];
  aiError: string | null;
};

function publicClient() {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

/** Limits AI use per visitor and per day so the public page can't run up costs. */
async function allowAiCall(): Promise<boolean> {
  const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
  const ip = (getRequestHeader("cf-connecting-ip") || getRequestHeader("x-forwarded-for") || "unknown").split(",")[0]!.trim().slice(0, 64);
  const since15 = new Date(Date.now() - 15 * 60_000).toISOString();
  const sinceDay = new Date(Date.now() - 24 * 3600_000).toISOString();
  const [mine, all] = await Promise.all([
    sb.from("otp_rate_events").select("id", { count: "exact", head: true }).eq("kind", "advisor").eq("key", ip).gte("created_at", since15),
    sb.from("otp_rate_events").select("id", { count: "exact", head: true }).eq("kind", "advisor").gte("created_at", sinceDay),
  ]);
  if ((mine.count ?? 0) >= 8 || (all.count ?? 0) >= 400) return false;
  await sb.from("otp_rate_events").insert({ kind: "advisor", key: ip });
  return true;
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "tips", "products"],
  properties: {
    summary: { type: "string" },
    tips: { type: "array", items: { type: "string" } },
    products: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["slug", "reason"],
        properties: { slug: { type: "string" }, reason: { type: "string" } },
      },
    },
  },
} as const;

export const getPaintAdvice = createServerFn({ method: "POST" })
  .inputValidator((input: Partial<EstimateInput> & { note?: string; role?: string }) => ({
    estimate: sanitizeEstimateInput(input ?? {}),
    note: String(input?.note ?? "").slice(0, 300),
    role: input?.role === "painter" ? "painter" : "customer",
  }))
  .handler(async ({ data }): Promise<AdvisorResult> => {
    const estimate = estimatePaint(data.estimate);
    const base: AdvisorResult = { estimate, summary: null, tips: [], products: [], aiError: null };
    if (estimate.areaSqFt <= 0) return { ...base, aiError: "Kripya room ka size ya area daalein." };

    const sb = publicClient();
    const { data: cats } = await sb.from("categories").select("id, slug, parent_id");
    const roots = new Set((cats ?? []).filter((c) => c.slug === "paint" || c.slug === "polish").map((c) => c.id));
    let grew = true;
    while (grew) {
      grew = false;
      for (const c of cats ?? []) if (c.parent_id && roots.has(c.parent_id) && !roots.has(c.id)) { roots.add(c.id); grew = true; }
    }
    const { data: rows } = await sb
      .from("products")
      .select("slug, name, description, variants, availability, images, brand:brands(name), category:categories(name)")
      .in("category_id", [...roots])
      .limit(80);
    const catalogue = (rows ?? []).map((p) => ({
      slug: p.slug,
      name: p.name,
      brand: (p.brand as { name: string } | null)?.name ?? null,
      category: (p.category as { name: string } | null)?.name ?? null,
      description: (p.description ?? "").slice(0, 300),
      variants: p.variants,
      availability: p.availability,
      image: (p.images as string[] | null)?.[0] ?? null,
    }));

    if (!(await allowAiCall())) return { ...base, aiError: "Abhi bahut zyada sawaal aa gaye hain. Litre ka hisaab neeche hai — product suggestion ke liye thodi der baad try karein ya WhatsApp karein." };

    const i = data.estimate;
    const facts = {
      user: data.role,
      surface: SURFACES[i.surface],
      paint_type: PAINT_TYPES[i.paintType],
      condition: CONDITIONS[i.condition],
      area_sq_ft: estimate.areaSqFt,
      coats: estimate.coats,
      coverage_sq_ft_per_litre_per_coat: estimate.coveragePerLitre,
      paint_litres_incl_10pct_wastage: estimate.paintLitres,
      primer_litres: estimate.primerLitres,
      putty_needed: estimate.needsPutty,
      suggested_packs: estimate.packs,
      customer_note: data.note || null,
    };

    try {
      const { generateResponse } = await import("@lovable.dev/ai-gateway");
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions:
          "You are the paint advisor of Vinayak Paints & Hardware, a paint shop in Alwar, Rajasthan. Reply in simple Hinglish (Hindi in Latin script mixed with English). " +
          "Explain the given estimate in 2-4 short sentences using exactly the numbers provided — never recalculate or change them. " +
          "Give 2-4 practical tips (surface preparation, drying time between coats, buying a little extra). " +
          "Recommend up to 4 products ONLY from the provided catalogue, using their exact slug, each with a one-line reason. If nothing fits, return an empty list. " +
          "NEVER mention prices, costs, rupees, discounts or rates — the shop gives prices only on WhatsApp. Do not invent brands or products.",
        input: [
          { role: "user", content: `Estimate facts (JSON): ${JSON.stringify(facts)}\n\nShop catalogue (JSON): ${JSON.stringify(catalogue.map(({ image: _img, ...c }) => c))}\n\nReturn JSON.` },
        ],
        text: { format: { type: "json_schema", name: "paint_advice", strict: true, schema: SCHEMA } },
      });
      const text = res.output
        ?.flatMap((o) => (o.type === "message" ? o.content : []))
        .map((c) => (c.type === "output_text" ? c.text : ""))
        .join("");
      const parsed = JSON.parse(text || "{}") as { summary?: string; tips?: string[]; products?: { slug: string; reason: string }[] };
      const bySlug = new Map(catalogue.map((c) => [c.slug, c]));
      const noPrice = (s: string) => !/(₹|\brs\.?\s*\d|rupe|price|keemat|kimat|rate\b|discount)/i.test(s);
      const products = (parsed.products ?? [])
        .filter((p) => bySlug.has(p.slug))
        .slice(0, 4)
        .map((p) => {
          const c = bySlug.get(p.slug)!;
          return { slug: c.slug, name: c.name, brand: c.brand, availability: c.availability, image: c.image, reason: noPrice(p.reason) ? p.reason.slice(0, 240) : "" };
        });
      return {
        ...base,
        summary: parsed.summary && noPrice(parsed.summary) ? parsed.summary.slice(0, 900) : null,
        tips: (parsed.tips ?? []).filter(noPrice).slice(0, 4).map((t) => t.slice(0, 240)),
        products,
      };
    } catch (err) {
      console.error("Paint advisor AI failed:", err instanceof Error ? `${err.name}: ${err.message}` : err);
      return { ...base, aiError: "AI salah abhi nahi mil payi. Litre ka hisaab neeche diya hai — product ke liye WhatsApp karein." };
    }
  });
