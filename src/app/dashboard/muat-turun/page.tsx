"use client";

import { useState } from "react";
import { Download, FileText, FolderOpen } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayCard } from "@/components/ui/ClayCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChips } from "@/components/ui/FilterChips";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { KATEGORI_LABELS, roleKategori } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import { KATEGORI_KOKU, type MuatTurun } from "@/lib/types";
import { formatTarikh } from "@/lib/utils/format";

const FILTERS = [
  { value: "SEMUA", label: "Semua" },
  { value: "UMUM", label: "Umum" },
  ...KATEGORI_KOKU.map((k) => ({ value: k, label: k })),
];

function kategoriLabel(k: MuatTurun["kategori"]): string {
  return k === "UMUM" ? "Umum" : KATEGORI_LABELS[k];
}

/** True when the form has a real file link (mock rows use "#"). */
function hasFile(item: MuatTurun): boolean {
  return Boolean(item.drive_url) && item.drive_url !== "#";
}

/** Pusat Muat Turun: PDF forms, filtered by category. Penasihat/Penyelaras start on their own category. */
export default function MuatTurunPage() {
  const { activeRole } = useAuth();
  const [filter, setFilter] = useState(() => (activeRole && roleKategori(activeRole)) ?? "SEMUA");
  const { data } = useAsyncData(
    async () => (await repository.list("Muat_Turun")).sort((a, b) => b.tarikh_muat_naik.localeCompare(a.tarikh_muat_naik)),
    [],
  );

  const results = (data ?? []).filter((item) => filter === "SEMUA" || item.kategori === filter);

  return (
    <div className="flex flex-col gap-4">
      <FilterChips label="Penapis kategori borang" options={FILTERS} value={filter} onChange={setFilter} />
      <p role="status" className="text-sm text-muted">
        {data ? `${results.length} borang` : "Memuatkan…"}
      </p>

      {data && results.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="Tiada borang"
          description="Tiada borang untuk kategori ini. Cuba pilih Semua."
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {results.map((item) => (
            <li key={item.id}>
              <ClayCard className="flex h-full flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-800">
                    <FileText aria-hidden className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-bold">{item.nama_borang}</h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                      <ClayBadge tone="blue">{kategoriLabel(item.kategori)}</ClayBadge>
                      <span>Dimuat naik {formatTarikh(item.tarikh_muat_naik)}</span>
                    </div>
                  </div>
                </div>
                {hasFile(item) ? (
                  <a
                    href={item.drive_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="clay-btn clay-btn-primary shrink-0"
                    aria-label={`Muat turun ${item.nama_borang}`}
                  >
                    <Download aria-hidden className="size-5" />
                    Muat Turun
                  </a>
                ) : (
                  <span className="shrink-0 rounded-2xl bg-input px-4 py-3 text-center text-sm text-muted">
                    Fail belum dimuat naik
                  </span>
                )}
              </ClayCard>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
