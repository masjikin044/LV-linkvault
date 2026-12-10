"use client";

import { useEffect, useState } from "react";
import { normalizeHex } from "@/lib/validation/url";

/** Color picker + input HEX manual. `onChange` hanya dipanggil dengan HEX valid 6 digit. */
export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const valid = normalizeHex(text) !== null;

  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex items-center gap-2">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value.toLowerCase())} aria-label={`${label} (color picker)`} className="h-10 w-12 cursor-pointer rounded-lg border border-vault-border bg-transparent p-1" />
        <input
          value={text}
          onChange={(e) => { setText(e.target.value); const n = normalizeHex(e.target.value); if (n) onChange(n); }}
          aria-label={`${label} (HEX)`}
          aria-invalid={!valid}
          maxLength={7}
          placeholder="#1e3a8a"
          className="input font-mono"
        />
      </div>
      {!valid && <p className="mt-1 text-xs text-vault-danger">Format HEX: #rgb atau #rrggbb.</p>}
    </div>
  );
}
