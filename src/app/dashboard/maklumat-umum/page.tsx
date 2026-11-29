"use client";

import { useState } from "react";
import { CalendarDays, Megaphone, Search } from "lucide-react";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayInput } from "@/components/ui/ClayInput";
import { ClayTabs } from "@/components/ui/ClayTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChips } from "@/components/ui/FilterChips";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { KATEGORI_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import type { TakwimKoku } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { formatTarikh, todayIso } from "@/lib/utils/format";

const TABS = [
  { id: "pemakluman", label: "Pemakluman" },
  { id: "takwim", label: "Takwim Koku" },
  { id: "rumah-sukan", label: "Ahli Rumah Sukan" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function Pemakluman() {
  const { data } = useAsyncData(
    async () =>
      (await repository.list("Pengumuman", (p) => p.aktif)).sort((a, b) => b.tarikh.localeCompare(a.tarikh)),
    [],
  );
  if (data && data.length === 0) return <EmptyState icon={Megaphone} title="Tiada pemakluman" />;
  return (
    <ul className="flex flex-col gap-3">
      {data?.map((p) => (
        <li key={p.id}>
          <ClayCard as="article" className="flex flex-col gap-1.5">
            <time dateTime={p.tarikh} className="text-sm font-medium text-muted">
              {formatTarikh(p.tarikh)}
            </time>
            <h2 className="font-bold">{p.tajuk}</h2>
            <p className="text-sm leading-relaxed">{p.kandungan}</p>
          </ClayCard>
        </li>
      ))}
    </ul>
  );
}

function kategoriLabel(k: TakwimKoku["kategori"]): string {
  return k === "UMUM" ? "Umum" : KATEGORI_LABELS[k];
}

function Takwim() {
  const { data } = useAsyncData(
    async () => (await repository.list("Takwim_Koku")).sort((a, b) => a.tarikh.localeCompare(b.tarikh)),
    [],
  );
  const today = todayIso();
  if (data && data.length === 0) return <EmptyState icon={CalendarDays} title="Takwim kosong" />;
  return (
    <ol className="flex flex-col gap-3">
      {data?.map((t) => {
        const past = t.tarikh < today;
        const [day, month] = formatTarikh(t.tarikh).split(" ");
        return (
          <li key={t.id}>
            <ClayCard className={cn("flex items-start gap-4", past && "opacity-75")}>
              <time
                dateTime={t.tarikh}
                className={cn(
                  "flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl leading-none",
                  past ? "bg-slate-200 text-slate-700" : "bg-blue-100 text-blue-800",
                )}
              >
                <span className="text-xl font-bold">{day}</span>
                <span className="text-xs font-semibold uppercase">{month}</span>
              </time>
              <div className="min-w-0 flex-1">
                <h2 className="font-bold">{t.perkara}</h2>
                <p className="text-sm text-muted">
                  {formatTarikh(t.tarikh)}
                  {t.catatan && ` · ${t.catatan}`}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <ClayBadge tone="blue">{kategoriLabel(t.kategori)}</ClayBadge>
                  {past && <ClayBadge tone="gray">Telah berlalu</ClayBadge>}
                </div>
              </div>
            </ClayCard>
          </li>
        );
      })}
    </ol>
  );
}

function AhliRumahSukan() {
  const [rumah, setRumah] = useState("SEMUA");
  const [query, setQuery] = useState("");
  const { data } = useAsyncData(
    async () => (await repository.list("Pelajar", (p) => p.aktif)).sort((a, b) => a.nama.localeCompare(b.nama, "ms")),
    [],
  );

  const houses = [...new Set(data?.map((p) => p.rumah_sukan))].sort();
  const q = query.trim().toLowerCase();
  const results = (data ?? []).filter(
    (p) =>
      (rumah === "SEMUA" || p.rumah_sukan === rumah) &&
      (!q || p.nama.toLowerCase().includes(q) || p.no_maktab.toLowerCase().includes(q)),
  );

  return (
    <div className="flex flex-col gap-4">
      <ClayInput
        label="Cari pelajar"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Nama atau No Maktab"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
      />
      <FilterChips
        label="Penapis rumah sukan"
        value={rumah}
        onChange={setRumah}
        options={[{ value: "SEMUA", label: "Semua" }, ...houses.map((h) => ({ value: h, label: h }))]}
      />
      <p role="status" className="text-sm text-muted">
        {data ? `${results.length} pelajar` : "Memuatkan…"}
      </p>
      {data && results.length === 0 ? (
        <EmptyState icon={Search} title="Tiada padanan" description="Cuba nama, No Maktab atau rumah sukan lain." />
      ) : (
        <ClayCard padded={false}>
          <ul className="divide-y divide-slate-200">
            {results.map((p) => (
              <li key={p.no_maktab} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{p.nama}</p>
                  <p className="text-sm text-muted">
                    <span className="font-mono">{p.no_maktab}</span>
                    {p.kelas && ` · ${p.kelas}`}
                    {!p.kelas && p.tingkatan && ` · Tingkatan ${p.tingkatan}`}
                  </p>
                </div>
                <ClayBadge tone="blue" className="shrink-0">
                  {p.rumah_sukan}
                </ClayBadge>
              </li>
            ))}
          </ul>
        </ClayCard>
      )}
    </div>
  );
}

/** Maklumat Umum: announcements, koku calendar and student list by sports house. */
export default function MaklumatUmumPage() {
  const [tab, setTab] = useState<TabId>("pemakluman");

  return (
    <ClayTabs label="Maklumat Umum" tabs={TABS} value={tab} onChange={(id) => setTab(id as TabId)}>
      {tab === "pemakluman" && <Pemakluman />}
      {tab === "takwim" && <Takwim />}
      {tab === "rumah-sukan" && <AhliRumahSukan />}
    </ClayTabs>
  );
}
