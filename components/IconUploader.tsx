"use client";

import { useEffect, useRef, useState } from "react";
import { Globe, Image as ImageIcon, RotateCcw, Upload } from "lucide-react";
import { ResourceIcon } from "@/components/ResourceIcon";
import { faviconFor } from "@/lib/icon-src";
import { isSafeIconUrl } from "@/lib/validation/url";
import type { FaviconType, ResourceType } from "@/types/database";

/**
 * Pengatur ikon: Auto Icon / Upload Icon / Icon URL + Preview + Reset Icon.
 * Menghasilkan field form: favicon_type, favicon_url, icon_file.
 */
export function IconUploader({
  linkUrl, resourceType, initialType, initialUrl,
}: { linkUrl: string; resourceType: ResourceType; initialType: FaviconType; initialUrl: string | null }) {
  const [mode, setMode] = useState<FaviconType>(initialType);
  const [iconUrl, setIconUrl] = useState(initialType === "url" ? initialUrl ?? "" : "");
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const existingUpload = initialType === "upload" ? initialUrl : null;

  useEffect(() => () => { if (fileUrl) URL.revokeObjectURL(fileUrl); }, [fileUrl]);

  const urlValid = iconUrl === "" || isSafeIconUrl(iconUrl);
  const previewSrc =
    mode === "auto" ? faviconFor(linkUrl)
    : mode === "upload" ? fileUrl ?? existingUpload
    : isSafeIconUrl(iconUrl) ? iconUrl : null;

  function pickFile(f: File | undefined) {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFileUrl(f ? URL.createObjectURL(f) : null);
    setFileName(f?.name ?? "");
  }
  function reset() {
    setMode("auto");
    setIconUrl("");
    pickFile(undefined);
    if (fileRef.current) fileRef.current.value = "";
  }

  const seg = (m: FaviconType) =>
    `inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${mode === m ? "bg-vault-silver text-vault-on-silver" : "text-vault-muted hover:text-vault-text"}`;

  return (
    <fieldset className="rounded-xl border border-vault-border p-4">
      <legend className="px-1 text-sm font-medium">Custom Icon</legend>
      <input type="hidden" name="favicon_type" value={mode} />
      <input type="hidden" name="favicon_url" value={mode === "url" ? iconUrl : mode === "upload" ? existingUpload ?? "" : ""} />
      <input ref={fileRef} type="file" name="icon_file" accept=".png,.jpg,.jpeg,.webp,.svg,.ico" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />

      <div className="flex items-start gap-4">
        <div className="flex flex-col items-center gap-1.5">
          <ResourceIcon src={previewSrc} type={resourceType} size={64} />
          <span className="text-xs text-vault-muted">Preview</span>
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex gap-1 rounded-xl border border-vault-border bg-vault-bg p-1" role="group" aria-label="Sumber ikon">
            <button type="button" className={seg("auto")} aria-pressed={mode === "auto"} onClick={() => setMode("auto")}><Globe className="h-3.5 w-3.5" /> Auto Icon</button>
            <button type="button" className={seg("upload")} aria-pressed={mode === "upload"} onClick={() => { setMode("upload"); if (!fileUrl && !existingUpload) fileRef.current?.click(); }}><Upload className="h-3.5 w-3.5" /> Upload Icon</button>
            <button type="button" className={seg("url")} aria-pressed={mode === "url"} onClick={() => setMode("url")}><ImageIcon className="h-3.5 w-3.5" /> Icon URL</button>
          </div>

          {mode === "auto" && <p className="text-xs text-vault-muted">Favicon diambil otomatis dari URL resource. Jika gagal, ikon bawaan sesuai tipe ditampilkan.</p>}
          {mode === "upload" && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="btn btn-ghost py-1.5" onClick={() => fileRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" /> {fileUrl || existingUpload ? "Ganti file" : "Pilih file"}
              </button>
              <span className="truncate text-xs text-vault-muted">{fileName || (existingUpload ? "Ikon unggahan saat ini" : "PNG, JPG, WEBP, SVG, ICO · maks 512 KB")}</span>
            </div>
          )}
          {mode === "url" && (
            <div>
              <input type="url" value={iconUrl} onChange={(e) => setIconUrl(e.target.value)} placeholder="https://contoh.com/ikon.png" aria-label="URL gambar ikon" aria-invalid={!urlValid} className="input" />
              {!urlValid && <p className="mt-1 text-xs text-vault-danger">Harus https dan bukan alamat internal.</p>}
            </div>
          )}
          <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-xs text-vault-muted hover:text-vault-text">
            <RotateCcw className="h-3 w-3" /> Reset Icon (kembali ke otomatis)
          </button>
        </div>
      </div>
    </fieldset>
  );
}
