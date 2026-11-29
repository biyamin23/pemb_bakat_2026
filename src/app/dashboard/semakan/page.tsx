"use client";

import { useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { AdminFrame } from "@/components/admin/AdminFrame";
import { useActor } from "@/components/auth/AuthContext";
import { LaporanRow } from "@/components/dashboard/parts";
import { ReminderPanel } from "@/components/semakan/ReminderPanel";
import { ClayCard } from "@/components/ui/ClayCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChips } from "@/components/ui/FilterChips";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { isPengesah, isPenyelaras, KATEGORI_LABELS, roleKategori } from "@/lib/permissions";
import { repository } from "@/lib/repositories";

/**
 * Semakan: Penyelaras see their category's reports waiting for review (DIHANTAR);
 * Ketua Penyelaras and TPPB see reports waiting for approval (DISEMAK).
 */
export default function SemakanPage() {
  const actor = useActor();
  const kategori = actor ? roleKategori(actor.role) : null;
  const pengesah = actor ? isPengesah(actor.role) : false;
  const waitingStatus = pengesah ? "DISEMAK" : "DIHANTAR";
  const [view, setView] = useState("MENUNGGU");

  const { data } = useAsyncData(async () => {
    const [laporan, units] = await Promise.all([
      repository.list("Laporan_Pertemuan", (l) => l.status !== "DRAF" && (pengesah || l.kategori === kategori)),
      repository.list("Unit_Koku"),
    ]);
    return {
      // Oldest first, so the longest-waiting report is on top.
      laporan: laporan.sort((a, b) => a.tarikh.localeCompare(b.tarikh)),
      unitNames: new Map(units.map((u) => [u.unit_id, u.nama_unit])),
    };
  }, [kategori, pengesah]);

  const waiting = (data?.laporan ?? []).filter((l) => l.status === waitingStatus);
  const shown = view === "MENUNGGU" ? waiting : [...(data?.laporan ?? [])].reverse();

  if (!actor) return null;
  return (
    <AdminFrame permission={pengesah ? "laporan:confirm" : "laporan:review"}>
      <p className="text-sm text-muted">
        {pengesah
          ? "Laporan yang telah disemak oleh Penyelaras dan menunggu pengesahan anda."
          : isPenyelaras(actor.role) && kategori
            ? `Laporan ${KATEGORI_LABELS[kategori]} yang menunggu semakan anda.`
            : ""}
      </p>
      {actor.role === "KETUA_PENYELARAS" && <ReminderPanel />}
      <FilterChips
        label="Paparan semakan"
        value={view}
        onChange={setView}
        options={[
          { value: "MENUNGGU", label: `${pengesah ? "Menunggu pengesahan" : "Menunggu semakan"} (${waiting.length})` },
          { value: "SEMUA", label: "Semua" },
        ]}
      />
      {data && shown.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="Tiada laporan menunggu" description="Semua laporan telah diproses." />
      ) : (
        <ClayCard padded={false} className="p-2">
          <ul className="flex flex-col gap-1">
            {shown.map((l) => (
              <LaporanRow
                key={l.laporan_id}
                laporan={l}
                unitName={`${data?.unitNames.get(l.unit_id) ?? l.unit_id}${pengesah ? ` (${l.kategori})` : ""}`}
                href={`/dashboard/semakan/${l.laporan_id}`}
              />
            ))}
          </ul>
        </ClayCard>
      )}
    </AdminFrame>
  );
}
