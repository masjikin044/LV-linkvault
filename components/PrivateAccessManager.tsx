"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { setPermissionsAction } from "@/actions/access";
import { useToast } from "@/components/ToastNotification";

interface Props {
  links: { id: string; title: string }[];
  users: { id: string; username: string; is_active: boolean }[];
  granted: string[]; // "linkId:userId"
}

/** Matriks izin: baris = resource private, kolom = user. Klik sel, baris, atau kolom untuk grant/revoke massal. */
export function PrivateAccessManager({ links, users, granted }: Props) {
  const [perm, setPerm] = useState(() => new Set(granted));
  const [q, setQ] = useState("");
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  const key = (l: string, u: string) => `${l}:${u}`;
  const visible = useMemo(() => links.filter((l) => l.title.toLowerCase().includes(q.toLowerCase())), [links, q]);

  function apply(pairs: { link_id: string; user_id: string }[], grant: boolean) {
    const changed = pairs.filter((p) => perm.has(key(p.link_id, p.user_id)) !== grant);
    if (changed.length === 0) return;
    const prev = perm;
    const next = new Set(perm);
    changed.forEach((p) => (grant ? next.add(key(p.link_id, p.user_id)) : next.delete(key(p.link_id, p.user_id))));
    setPerm(next);
    start(async () => {
      const res = await setPermissionsAction({ grant, pairs: changed });
      if (!res.ok) { setPerm(prev); toast(res.error, "error"); return; }
      toast(`${changed.length} izin ${grant ? "diberikan" : "dicabut"}`);
      router.refresh();
    });
  }

  if (links.length === 0) return <div className="panel px-6 py-14 text-center text-sm text-vault-muted">Belum ada resource private. Ubah visibility resource menjadi Private di Management Link.</div>;
  if (users.length === 0) return <div className="panel px-6 py-14 text-center text-sm text-vault-muted">Belum ada user biasa. Tambahkan di Management User.</div>;

  const mini = "rounded px-1.5 py-0.5 text-[11px] text-vault-muted hover:bg-vault-raised hover:text-vault-text";
  return (
    <div className={pending ? "opacity-80" : ""}>
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-vault-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari resource private…" aria-label="Cari resource private" className="input pl-10" />
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-vault-border">
            <tr>
              <th scope="col" className="sticky left-0 z-10 min-w-[14rem] bg-vault-card px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-vault-muted">Resource</th>
              {users.map((u) => (
                <th key={u.id} scope="col" className="min-w-[7rem] px-3 py-3 text-center font-medium">
                  <div className="truncate" title={u.username}>{u.username}</div>
                  <div className="mt-1 flex justify-center gap-1">
                    <button type="button" className={mini} onClick={() => apply(visible.map((l) => ({ link_id: l.id, user_id: u.id })), true)}>semua</button>
                    <button type="button" className={mini} onClick={() => apply(visible.map((l) => ({ link_id: l.id, user_id: u.id })), false)}>kosong</button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-vault-border">
            {visible.map((l) => (
              <tr key={l.id}>
                <th scope="row" className="sticky left-0 bg-vault-card px-4 py-3 text-left font-medium">
                  <div className="truncate" title={l.title}>{l.title}</div>
                  <div className="mt-1 flex gap-1">
                    <button type="button" className={mini} onClick={() => apply(users.map((u) => ({ link_id: l.id, user_id: u.id })), true)}>beri semua</button>
                    <button type="button" className={mini} onClick={() => apply(users.map((u) => ({ link_id: l.id, user_id: u.id })), false)}>cabut semua</button>
                  </div>
                </th>
                {users.map((u) => (
                  <td key={u.id} className="px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={perm.has(key(l.id, u.id))}
                      onChange={(e) => apply([{ link_id: l.id, user_id: u.id }], e.target.checked)}
                      aria-label={`${u.username} — ${l.title}`}
                      className="h-4 w-4 cursor-pointer accent-[rgb(var(--v-silver))]"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-vault-muted">Perubahan disimpan langsung. Admin selalu dapat melihat semua resource private.</p>
    </div>
  );
}
