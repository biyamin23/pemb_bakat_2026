"use client";

import { useState } from "react";
import { History, ScrollText } from "lucide-react";
import { AdminFrame, SUPER_ADMIN_SECTIONS } from "@/components/admin/AdminFrame";
import { ClayButton } from "@/components/ui/ClayButton";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayInput } from "@/components/ui/ClayInput";
import { ClaySelect } from "@/components/ui/ClaySelect";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { repository } from "@/lib/repositories";
import { formatMasa } from "@/lib/utils/format";

const PAGE_SIZE = 30;

/** YYYY-MM-DD of an ISO timestamp in Malaysia time. */
function localDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(new Date(iso));
}

async function load() {
  const [logs, users] = await Promise.all([repository.list("Audit_Logs"), repository.list("Users")]);
  return {
    logs: logs.sort((a, b) => b.masa.localeCompare(a.masa)),
    userNames: new Map(users.map((u) => [u.user_id, u.nama])),
  };
}

/** Super Admin · Audit Logs: newest first, filtered by module, date range and text. */
export default function AuditLogsPage() {
  const { data } = useAsyncData(load, []);
  const [modul, setModul] = useState("");
  const [dari, setDari] = useState("");
  const [hingga, setHingga] = useState("");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE_SIZE);

  const modules = [...new Set(data?.logs.map((l) => l.modul))].sort();
  const q = query.trim().toLowerCase();
  const results = (data?.logs ?? []).filter((l) => {
    const day = localDate(l.masa);
    const nama = (l.user_id && data?.userNames.get(l.user_id)) || "";
    return (
      (!modul || l.modul === modul) &&
      (!dari || day >= dari) &&
      (!hingga || day <= hingga) &&
      (!q || [l.aksi, l.butiran, l.no_gaji, nama].some((v) => v.toLowerCase().includes(q)))
    );
  });

  return (
    <AdminFrame permission="audit:view" sections={SUPER_ADMIN_SECTIONS}>
      <ClayCard as="section" aria-label="Penapis" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ClaySelect
          label="Modul"
          value={modul}
          onChange={(e) => setModul(e.target.value)}
          placeholder="Semua modul"
          options={modules.map((m) => ({ value: m, label: m }))}
        />
        <ClayInput label="Dari tarikh" type="date" value={dari} max={hingga || undefined} onChange={(e) => setDari(e.target.value)} />
        <ClayInput label="Hingga tarikh" type="date" value={hingga} min={dari || undefined} onChange={(e) => setHingga(e.target.value)} />
        <ClayInput label="Cari" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Aksi, nama, No Gaji" />
      </ClayCard>

      <p role="status" className="text-sm text-muted">
        {data ? `${results.length} rekod` : "Memuatkan…"}
      </p>

      {data && results.length === 0 ? (
        <EmptyState icon={ScrollText} title="Tiada rekod" description="Tiada log sepadan dengan penapis." />
      ) : (
        <ClayCard padded={false}>
          <ul className="divide-y divide-slate-200">
            {results.slice(0, shown).map((log) => (
              <li key={log.log_id} className="flex items-start gap-3 px-4 py-3">
                <History aria-hidden className="mt-0.5 size-5 shrink-0 text-muted" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {log.aksi} <span className="font-normal text-muted">· {log.modul}</span>
                  </p>
                  <p className="text-sm text-muted">
                    {(log.user_id && data?.userNames.get(log.user_id)) || "—"} ({log.no_gaji})
                  </p>
                  <p className="text-sm">{log.butiran}</p>
                </div>
                <time dateTime={log.masa} className="shrink-0 text-xs text-muted">
                  {formatMasa(log.masa)}
                </time>
              </li>
            ))}
          </ul>
        </ClayCard>
      )}
      {results.length > shown && (
        <ClayButton variant="secondary" onClick={() => setShown((n) => n + PAGE_SIZE)}>
          Papar {Math.min(PAGE_SIZE, results.length - shown)} lagi
        </ClayButton>
      )}
    </AdminFrame>
  );
}
