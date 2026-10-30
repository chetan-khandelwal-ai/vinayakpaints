import { useQuery } from "@tanstack/react-query";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { telLink, whatsappLink } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { Empty, RowActions, TabHeader, useRefreshAll } from "./common";

export function EnquiriesTab() {
  const refresh = useRefreshAll();
  const enquiries = useQuery({
    queryKey: ["admin", "enquiries"],
    queryFn: async () => {
      const { data, error } = await supabase.from("enquiries").select("*").order("created_at", { ascending: false }).limit(300);
      if (error) throw error;
      return data;
    },
  });
  const list = enquiries.data ?? [];

  async function setStatus(id: string, status: string) {
    const { error } = await supabase.from("enquiries").update({ status }).eq("id", id);
    if (error) { toast.error("Update nahi ho paya"); return; }
    refresh();
  }
  async function remove(id: string) {
    await supabase.from("enquiries").delete().eq("id", id);
    refresh();
  }

  return (
    <div>
      <TabHeader title="Customer Enquiries" subtitle={`${list.filter((e) => e.status === "new").length} nayi enquiries`} />
      {enquiries.isLoading ? <p className="text-muted-foreground">Load ho raha hai…</p> : list.length === 0 ? <Empty>Abhi tak koi enquiry nahi aayi. Contact form se aayi enquiries yahan dikhengi.</Empty> : (
        <ul className="space-y-3">
          {list.map((e) => (
            <li key={e.id} className={cn("rounded-2xl border bg-card p-4 shadow-card", e.status === "new" ? "border-gold" : "border-border")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-navy">{e.name}</span>
                    {e.status === "new" && <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold uppercase text-gold-foreground">Nayi</span>}
                  </div>
                  <div className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString("en-IN")}</div>
                </div>
                <RowActions name={`${e.name} ki enquiry`} onDelete={() => remove(e.id)} />
              </div>
              {e.product_name && <div className="mt-2 text-sm font-semibold">Product: {e.product_name}</div>}
              <p className="mt-2 whitespace-pre-line text-sm text-foreground">{e.message}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline"><a href={telLink(e.phone)}><Phone /> {e.phone}</a></Button>
                <Button asChild size="sm" variant="whatsapp"><a href={whatsappLink(`Namaste ${e.name} ji, Vinayak Paints & Hardware se baat kar rahe hain.`, e.phone)} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp</a></Button>
                {e.email && <Button asChild size="sm" variant="outline"><a href={`mailto:${e.email}`}><Mail /> Email</a></Button>}
                <Button size="sm" variant="ghost" onClick={() => setStatus(e.id, e.status === "new" ? "contacted" : "new")}>
                  {e.status === "new" ? "Contacted mark karein" : "Nayi mark karein"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
