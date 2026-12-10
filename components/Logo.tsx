/* eslint-disable @next/next/no-img-element */
/** Logo VL/ZCNEO. Memakai logo dari Website Settings bila ada, jika tidak logo bawaan. */
export function Logo({ src, className = "h-8" }: { src?: string | null; className?: string }) {
  return (
    <img
      src={src || "/brand/logo-mark.png"}
      alt="ZCNEO LinkVault"
      className={`w-auto select-none object-contain ${src ? "" : "logo-default"} ${className}`}
      draggable={false}
    />
  );
}
