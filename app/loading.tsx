import { Logo } from "@/components/Logo";

export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Memuat">
      <Logo className="h-12 animate-pulse" />
    </div>
  );
}
