"use client";

import { useMemo, useState } from "react";
import { Pencil, Search, Trash2, UserPlus, Users } from "lucide-react";
import { AdminFrame } from "@/components/admin/AdminFrame";
import { useActor } from "@/components/auth/AuthContext";
import { ClayBadge } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
import { showError } from "@/components/ui/ErrorToast";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayInput } from "@/components/ui/ClayInput";
import { ClayModal } from "@/components/ui/ClayModal";
import { ClaySelect } from "@/components/ui/ClaySelect";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAsyncData } from "@/lib/hooks/useAsyncData";
import { isPenasihat, roleKategori } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import type { AhliUnit, Pelajar, UnitKoku } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { registerAhli, removeAhli, updateJawatanAhli } from "@/lib/actions";
import type { Actor } from "@/lib/workflow";

interface UnitData {
  members: (AhliUnit & { pelajar: Pelajar | undefined })[];
  pelajar: Pelajar[];
  /** no_maktab → unit name, for students already in another unit of this category. */
  inSameKategori: Map<string, string>;
}

async function loadUnit(unit: UnitKoku): Promise<UnitData> {
  const [ahli, pelajar, units] = await Promise.all([
    repository.list("Ahli_Unit"),
    repository.list("Pelajar", (p) => p.aktif),
    repository.list("Unit_Koku", (u) => u.kategori === unit.kategori),
  ]);
  const byNo = new Map(pelajar.map((p) => [p.no_maktab, p]));
  const unitNames = new Map(units.map((u) => [u.unit_id, u.nama_unit]));
  return {
    members: ahli
      .filter((a) => a.unit_id === unit.unit_id)
      .map((a) => ({ ...a, pelajar: byNo.get(a.no_maktab) }))
      .sort((a, b) => (a.pelajar?.nama ?? a.no_maktab).localeCompare(b.pelajar?.nama ?? b.no_maktab, "ms")),
    pelajar: pelajar.sort((a, b) => a.nama.localeCompare(b.nama, "ms")),
    inSameKategori: new Map(
      ahli.filter((a) => unitNames.has(a.unit_id)).map((a) => [a.no_maktab, unitNames.get(a.unit_id)!]),
    ),
  };
}

function AddMembers({ actor, unit, data, onClose, onDone }: { actor: Actor; unit: UnitKoku; data: UnitData; onClose: () => void; onDone: (msg: string) => void }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const q = query.trim().toLowerCase();
  const results = data.pelajar.filter((p) => !q || p.nama.toLowerCase().includes(q) || p.no_maktab.toLowerCase().includes(q));

  function toggle(no: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(no)) next.delete(no);
      else next.add(no);
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setError(undefined);
    try {
      const { added, skipped } = await registerAhli(actor, unit, [...selected]);
      onDone(
        `${added} pelajar didaftarkan.` +
          (skipped.length ? ` ${skipped.length} dilangkau kerana sudah menyertai unit lain dalam kategori yang sama.` : ""),
      );
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  }

  return (
    <ClayModal
      open
      onClose={onClose}
      title={`Daftar Ahli · ${unit.nama_unit}`}
      footer={
        <>
          <ClayButton variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </ClayButton>
          <ClayButton onClick={save} disabled={selected.size === 0} loading={saving}>
            Daftar {selected.size} pelajar
          </ClayButton>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <ClayInput label="Cari pelajar" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nama atau No Maktab" />
        <p role="status" className="text-sm text-muted">
          {results.length} pelajar · {selected.size} dipilih
        </p>
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <ul className="flex max-h-[45dvh] flex-col divide-y divide-slate-200 overflow-y-auto rounded-2xl bg-input/60">
          {results.map((p) => {
            const otherUnit = data.inSameKategori.get(p.no_maktab);
            const disabled = Boolean(otherUnit);
            return (
              <li key={p.no_maktab}>
                <label className={cn("flex min-h-12 items-center gap-3 px-3 py-2", disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer")}>
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-[var(--primary-to)]"
                    checked={selected.has(p.no_maktab)}
                    disabled={disabled}
                    onChange={() => toggle(p.no_maktab)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{p.nama}</span>
                    <span className="block text-sm text-muted">
                      <span className="font-mono">{p.no_maktab}</span>
                      {p.kelas && ` · ${p.kelas}`}
                      {otherUnit && ` · sudah ahli ${otherUnit}`}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </ClayModal>
  );
}

function UnitMembers({ actor, unit }: { actor: Actor; unit: UnitKoku }) {
  const { data, reload } = useAsyncData(() => loadUnit(unit), [unit.unit_id]);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<string>();
  const [editing, setEditing] = useState<AhliUnit | null>(null);
  const [jawatan, setJawatan] = useState("");
  const [removing, setRemoving] = useState<(AhliUnit & { pelajar?: Pelajar }) | null>(null);
  const [busy, setBusy] = useState(false);

  async function saveJawatan() {
    if (!editing) return;
    setBusy(true);
    try {
      await updateJawatanAhli(actor, unit, editing, jawatan);
    } catch (e) {
      showError(e);
      setBusy(false);
      return;
    }
    setBusy(false);
    setEditing(null);
    reload();
  }

  async function confirmRemove() {
    if (!removing) return;
    setBusy(true);
    try {
      await removeAhli(actor, unit, removing);
    } catch (e) {
      showError(e);
      setBusy(false);
      return;
    }
    setBusy(false);
    setRemoving(null);
    reload();
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">
          {data ? `${data.members.length} ahli` : "Memuatkan…"}
        </p>
        <ClayButton icon={<UserPlus aria-hidden className="size-5" />} onClick={() => setAdding(true)}>
          Daftar Ahli
        </ClayButton>
      </div>
      {message && <p role="status" className="rounded-2xl bg-emerald-100 px-4 py-3 text-sm font-medium text-emerald-800">{message}</p>}

      {data && data.members.length === 0 ? (
        <EmptyState icon={Users} title="Belum ada ahli" description="Daftar pelajar daripada senarai Admin." />
      ) : (
        <ClayCard padded={false}>
          <ul className="divide-y divide-slate-200">
            {data?.members.map((m) => (
              <li key={m.ahli_id} className="flex items-center gap-2 px-4 py-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{m.pelajar?.nama ?? "(pelajar tidak aktif)"}</p>
                  <p className="text-sm text-muted">
                    <span className="font-mono">{m.no_maktab}</span>
                    {m.pelajar?.kelas && ` · ${m.pelajar.kelas}`}
                  </p>
                </div>
                <ClayBadge tone={m.jawatan_pelajar === "Ahli" ? "gray" : "blue"} className="shrink-0">
                  {m.jawatan_pelajar}
                </ClayBadge>
                <ClayButton
                  variant="ghost"
                  aria-label={`Ubah jawatan ${m.pelajar?.nama ?? m.no_maktab}`}
                  onClick={() => {
                    setEditing(m);
                    setJawatan(m.jawatan_pelajar);
                  }}
                  className="px-0"
                >
                  <Pencil aria-hidden className="size-5" />
                </ClayButton>
                <ClayButton variant="ghost" aria-label={`Buang ${m.pelajar?.nama ?? m.no_maktab}`} onClick={() => setRemoving(m)} className="px-0 text-danger">
                  <Trash2 aria-hidden className="size-5" />
                </ClayButton>
              </li>
            ))}
          </ul>
        </ClayCard>
      )}

      {adding && data && (
        <AddMembers
          actor={actor}
          unit={unit}
          data={data}
          onClose={() => setAdding(false)}
          onDone={(msg) => {
            setAdding(false);
            setMessage(msg);
            reload();
          }}
        />
      )}
      {editing && (
        <ClayModal
          open
          onClose={() => setEditing(null)}
          title="Jawatan Pelajar"
          footer={
            <>
              <ClayButton variant="secondary" onClick={() => setEditing(null)} disabled={busy}>
                Batal
              </ClayButton>
              <ClayButton onClick={saveJawatan} loading={busy}>
                Simpan
              </ClayButton>
            </>
          }
        >
          <ClayInput label="Jawatan" value={jawatan} onChange={(e) => setJawatan(e.target.value)} hint="Cth. Pengerusi, Setiausaha, Ketua, Ahli" />
        </ClayModal>
      )}
      {removing && (
        <ConfirmDialog open danger busy={busy} title="Buang ahli?" confirmLabel="Buang" onCancel={() => setRemoving(null)} onConfirm={confirmRemove}>
          {removing.pelajar?.nama ?? removing.no_maktab} akan dibuang daripada {unit.nama_unit}. Rekod kehadiran laporan lama tidak berubah.
        </ConfirmDialog>
      )}
    </>
  );
}

/** Ahli Unit: Penasihat manage their unit; Penyelaras pick any unit in their category. */
export default function AhliPage() {
  const actor = useActor();
  const kategori = actor ? roleKategori(actor.role) : null;
  const { data: units } = useAsyncData(
    async () => (kategori ? (await repository.list("Unit_Koku", (u) => u.kategori === kategori)).sort((a, b) => a.nama_unit.localeCompare(b.nama_unit, "ms")) : []),
    [kategori],
  );
  const [chosen, setChosen] = useState("");

  const unit = useMemo(() => {
    if (!actor || !units) return null;
    const id = isPenasihat(actor.role) ? actor.unitId : chosen || units[0]?.unit_id;
    return units.find((u) => u.unit_id === id) ?? null;
  }, [actor, units, chosen]);

  return (
    <AdminFrame permission="ahli:register">
      {actor && !isPenasihat(actor.role) && units && units.length > 0 && (
        <ClaySelect
          label="Unit"
          value={unit?.unit_id ?? ""}
          options={units.map((u) => ({ value: u.unit_id, label: u.nama_unit + (u.status === "AKTIF" ? "" : " (tidak aktif)") }))}
          onChange={(e) => setChosen(e.target.value)}
        />
      )}
      {unit && actor ? (
        <>
          <h2 className="text-lg font-bold">{unit.nama_unit}</h2>
          <UnitMembers key={unit.unit_id} actor={actor} unit={unit} />
        </>
      ) : (
        units && <EmptyState icon={Search} title="Tiada unit" description="Anda belum ditetapkan kepada mana-mana unit." />
      )}
    </AdminFrame>
  );
}
