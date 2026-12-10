import { SearchX } from "lucide-react";
import { ResourceCard } from "@/components/ResourceCard";
import type { CardLink } from "@/types/database";

export function ResourceGrid({
  links, savedIds, emptyText = "Belum ada resource yang cocok.",
}: { links: CardLink[]; savedIds: Set<string>; emptyText?: string }) {
  if (links.length === 0) {
    return (
      <div className="panel flex flex-col items-center gap-3 px-6 py-16 text-center text-vault-muted">
        <SearchX className="h-8 w-8" aria-hidden />
        <p className="text-sm">{emptyText}</p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {links.map((l) => <ResourceCard key={l.id} link={l} saved={savedIds.has(l.id)} />)}
    </div>
  );
}
