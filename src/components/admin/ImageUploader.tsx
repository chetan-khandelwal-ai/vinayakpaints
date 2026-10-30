import { ImagePlus, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { uploadImage } from "@/lib/image-upload";
import { imageUrl } from "@/lib/shop";

export function ImageUploader({
  value,
  onChange,
  folder,
  multiple = true,
  max = 8,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  folder: string;
  multiple?: boolean;
  max?: number;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const room = multiple ? max - value.length : 1;
      const picked = Array.from(files).slice(0, Math.max(room, 0));
      const keys: string[] = [];
      for (const f of picked) {
        if (f.size > 15 * 1024 * 1024) {
          toast.error(`${f.name} bahut badi file hai (max 15MB).`);
          continue;
        }
        keys.push(await uploadImage(f, folder));
      }
      onChange(multiple ? [...value, ...keys] : keys.slice(0, 1));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload fail ho gaya");
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      {value.map((k, i) => (
        <div key={k + i} className="relative h-24 w-24 overflow-hidden rounded-xl border border-border bg-muted">
          <img src={imageUrl(k)!} alt="" className="h-full w-full object-cover" />
          {i === 0 && multiple && <span className="absolute bottom-1 left-1 rounded bg-navy px-1.5 text-[10px] font-bold text-navy-foreground">Main</span>}
          <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-destructive text-destructive-foreground" aria-label="Photo hatayein">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      {(multiple ? value.length < max : true) && (
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="grid h-24 w-24 place-items-center rounded-xl border-2 border-dashed border-gold/60 bg-gold-soft/40 text-navy transition hover:bg-gold-soft">
          {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <span className="flex flex-col items-center gap-1 text-xs font-semibold"><ImagePlus className="h-6 w-6" />{multiple ? "Photos" : value.length ? "Badlein" : "Photo"}</span>}
        </button>
      )}
      <input ref={ref} type="file" accept="image/*" multiple={multiple} className="hidden" onChange={(e) => onFiles(e.target.files)} />
    </div>
  );
}
