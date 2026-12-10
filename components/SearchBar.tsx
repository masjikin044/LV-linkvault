"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

/** Input pencarian dengan debounce. `value` adalah nilai dari URL. */
export function SearchBar({
  value, onChange, placeholder = "Cari judul atau deskripsi…",
}: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [text, setText] = useState(value);
  const last = useRef(value);

  useEffect(() => {
    if (value !== last.current) { setText(value); last.current = value; }
  }, [value]);

  useEffect(() => {
    if (text === last.current) return;
    const t = setTimeout(() => { last.current = text; onChange(text); }, 300);
    return () => clearTimeout(t);
  }, [text, onChange]);

  return (
    <div className="relative min-w-[14rem] flex-1">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-vault-muted" aria-hidden />
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label="Cari resource"
        className="input pl-10 pr-9"
      />
      {text && (
        <button type="button" onClick={() => setText("")} aria-label="Hapus pencarian" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-vault-muted hover:text-vault-text">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
