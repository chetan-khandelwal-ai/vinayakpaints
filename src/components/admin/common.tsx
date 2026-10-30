import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export function useRefreshAll() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
}

export function dbError(e: { message: string } | null, fallback = "Save nahi ho paya") {
  if (!e) return;
  const msg = /row-level security|permission/i.test(e.message) ? "Aapka owner session expire ho gaya hai. Dobara login karein." : /duplicate key/i.test(e.message) ? "Ye naam/slug pehle se maujood hai." : `${fallback}: ${e.message}`;
  toast.error(msg);
  throw new Error(msg);
}

export function TabHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-2xl font-semibold text-navy">{title}</h2>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function FormDialog({ open, onOpenChange, title, children }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; children: ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] w-[calc(100vw-1rem)] max-w-2xl overflow-y-auto rounded-2xl p-5 sm:p-6">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-navy">{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SaveBar({ saving, onCancel }: { saving: boolean; onCancel: () => void }) {
  return (
    <div className="sticky bottom-0 -mx-5 mt-6 flex gap-3 border-t border-border bg-card px-5 pt-4 sm:-mx-6 sm:px-6">
      <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>Cancel</Button>
      <Button type="submit" variant="gold" className="flex-1" disabled={saving}>
        {saving && <Loader2 className="animate-spin" />} Save karein
      </Button>
    </div>
  );
}

export function RowActions({ onEdit, onDelete, name }: { onEdit?: () => void; onDelete: () => void; name: string }) {
  return (
    <div className="flex shrink-0 gap-1">
      {onEdit && (
        <Button size="icon" variant="ghost" onClick={onEdit} aria-label={`${name} edit karein`}><Pencil /></Button>
      )}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button size="icon" variant="ghost" className="text-destructive" aria-label={`${name} delete karein`}><Trash2 /></Button>
        </AlertDialogTrigger>
        <AlertDialogContent className="w-[calc(100vw-2rem)] rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete karein?</AlertDialogTitle>
            <AlertDialogDescription>"{name}" hamesha ke liye hat jayega.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{children}</div>;
}
