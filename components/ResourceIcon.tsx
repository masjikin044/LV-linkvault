"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import { RESOURCE_TYPE_ICONS } from "@/lib/icons";
import type { ResourceType } from "@/types/database";

/** Ikon resource. Satu komponen dipakai di kartu, form, detail, dan dashboard agar tampilannya selalu konsisten. */
export function ResourceIcon({
  src, type = "website", size = 48,
}: { src: string | null; type?: ResourceType; size?: number }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const box = { width: size, height: size };

  if (!src || failed) {
    const Fallback = RESOURCE_TYPE_ICONS[type] ?? RESOURCE_TYPE_ICONS.website;
    return (
      <div style={box} className="flex shrink-0 items-center justify-center rounded-xl border border-vault-border bg-vault-raised text-vault-silver">
        <Fallback style={{ width: size * 0.5, height: size * 0.5 }} aria-hidden />
      </div>
    );
  }
  return (
    <div style={box} className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-md">
      <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="h-full w-full object-contain" />
    </div>
  );
}
