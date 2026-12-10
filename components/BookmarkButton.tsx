"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { toggleBookmarkAction } from "@/actions/bookmarks";
import { useToast } from "@/components/ToastNotification";

export function BookmarkButton({ linkId, initial, labelled = false }: { linkId: string; initial: boolean; labelled?: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  useEffect(() => setSaved(initial), [initial]);

  function onClick() {
    const next = !saved;
    setSaved(next);
    start(async () => {
      const res = await toggleBookmarkAction(linkId, next);
      if (!res.ok) { setSaved(!next); toast(res.error, "error"); return; }
      toast(next ? "Resource disimpan" : "Dihapus dari simpanan", "info");
      router.refresh();
    });
  }

  const base = "inline-flex items-center justify-center gap-2 rounded-lg border transition disabled:opacity-60";
  const tone = saved
    ? "border-vault-silver bg-vault-silver text-vault-on-silver"
    : "border-vault-border bg-vault-panel/80 text-vault-muted backdrop-blur hover:text-vault-text";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved ? "Hapus dari simpanan" : "Simpan resource"}
      title={saved ? "Hapus dari simpanan" : "Simpan resource"}
      className={`${base} ${tone} ${labelled ? "px-4 py-2 text-sm" : "h-8 w-8"}`}
    >
      <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
      {labelled && (saved ? "Tersimpan" : "Simpan")}
    </button>
  );
}
