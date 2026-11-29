"use client";

import { useState, type ChangeEvent } from "react";
import { CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayBadge, type BadgeTone } from "@/components/ui/ClayBadge";
import { ClayButton } from "@/components/ui/ClayButton";
import { ClayModal } from "@/components/ui/ClayModal";
import { FilterChips } from "@/components/ui/FilterChips";
import { writeAudit } from "@/lib/audit";
import { repository } from "@/lib/repositories";
import { downloadStudentTemplate, parseStudentFile, type ImportRow, type ImportStatus } from "@/lib/utils/csvParser";

const STATUS: Record<ImportStatus, { label: string; tone: BadgeTone }> = {
  baru: { label: "Baharu", tone: "emerald" },
  duplikat_data: { label: "Sudah wujud", tone: "amber" },
  duplikat_fail: { label: "Berulang", tone: "amber" },
  tidak_sah: { label: "Tidak sah", tone: "coral" },
};

interface ImportPelajarModalProps {
  existingNoMaktab: ReadonlySet<string>;
  onClose: () => void;
  onImported: () => void;
}

/**
 * Bulk student import: download template, pick a .csv/.xlsx file, preview every row with
 * its status, then save only the new rows. Duplicate No Maktab rows are skipped.
 */
export function ImportPelajarModal({ existingNoMaktab, onClose, onImported }: ImportPelajarModalProps) {
  const { user } = useAuth();
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [error, setError] = useState<string>();
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const [view, setView] = useState("SEMUA");

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (!file) return;
    setFileName(file.name);
    setReading(true);
    setError(undefined);
    setRows(null);
    const result = await parseStudentFile(file, existingNoMaktab);
    setReading(false);
    if (result.ok) setRows(result.rows);
    else setError(result.error);
  }

  const baru = rows?.filter((r) => r.status === "baru") ?? [];
  const bermasalah = rows?.filter((r) => r.status !== "baru") ?? [];
  const shown = view === "BARU" ? baru : view === "MASALAH" ? bermasalah : (rows ?? []);

  async function save() {
    if (!user || baru.length === 0) return;
    setSaving(true);
    setError(undefined);
    try {
      // One write for the whole file (Google Sheets allows ~60 requests a minute).
      await repository.createMany("Pelajar", baru.map((row) => ({ ...row.pelajar, aktif: true })));
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
      return;
    }
    await writeAudit(
      user,
      "IMPORT_PELAJAR",
      "PELAJAR",
      `${baru.length} pelajar disimpan, ${bermasalah.length} baris dilangkau (fail: ${fileName})`,
    );
    setSaving(false);
    setSavedCount(baru.length);
    onImported();
  }

  return (
    <ClayModal
      open
      onClose={onClose}
      title="Import Pukal Pelajar"
      className="sm:max-w-2xl"
      footer={
        savedCount !== null ? (
          <ClayButton onClick={onClose}>Selesai</ClayButton>
        ) : (
          <>
            <ClayButton variant="secondary" onClick={onClose} disabled={saving}>
              Batal
            </ClayButton>
            <ClayButton onClick={save} disabled={baru.length === 0} loading={saving}>
              Simpan {baru.length} pelajar baharu
            </ClayButton>
          </>
        )
      }
    >
      {savedCount !== null ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <CheckCircle2 aria-hidden className="size-12 text-emerald-700" />
          <p role="status" className="font-bold">
            {savedCount} pelajar berjaya disimpan.
          </p>
          {bermasalah.length > 0 && <p className="text-sm text-muted">{bermasalah.length} baris dilangkau kerana duplikat atau tidak sah.</p>}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <section aria-labelledby="langkah-1" className="flex flex-col gap-2">
            <h3 id="langkah-1" className="text-sm font-semibold">
              1. Muat turun templat
            </h3>
            <p className="text-sm text-muted">
              Lajur: <span className="font-mono">no_maktab</span>, <span className="font-mono">nama</span> (wajib),{" "}
              <span className="font-mono">rumah_sukan</span>, <span className="font-mono">tingkatan</span>,{" "}
              <span className="font-mono">kelas</span>.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <ClayButton variant="secondary" icon={<Download aria-hidden className="size-4" />} onClick={() => downloadStudentTemplate("xlsx")}>
                Templat .xlsx
              </ClayButton>
              <ClayButton variant="secondary" icon={<Download aria-hidden className="size-4" />} onClick={() => downloadStudentTemplate("csv")}>
                Templat .csv
              </ClayButton>
            </div>
          </section>

          <section aria-labelledby="langkah-2" className="flex flex-col gap-2">
            <h3 id="langkah-2" className="text-sm font-semibold">
              2. Pilih fail
            </h3>
            <label className="clay-btn clay-btn-primary cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-primary">
              <Upload aria-hidden className="size-5" />
              {reading ? "Membaca fail…" : "Pilih fail CSV / Excel"}
              <input type="file" accept=".csv,.xlsx,.xls" onChange={onFile} className="sr-only" disabled={reading || saving} />
            </label>
            {fileName && (
              <p className="flex items-center gap-2 text-sm text-muted">
                <FileSpreadsheet aria-hidden className="size-4" />
                {fileName}
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm font-medium text-danger">
                {error}
              </p>
            )}
          </section>

          {rows && (
            <section aria-labelledby="langkah-3" className="flex flex-col gap-3">
              <h3 id="langkah-3" className="text-sm font-semibold">
                3. Pratonton ({rows.length} baris)
              </h3>
              <p role="status" className="text-sm">
                <span className="font-semibold text-emerald-800">{baru.length} baharu</span> ·{" "}
                <span className="font-semibold text-red-800">{bermasalah.length} akan dilangkau</span>
              </p>
              <FilterChips
                label="Tapis pratonton"
                value={view}
                onChange={setView}
                options={[
                  { value: "SEMUA", label: `Semua (${rows.length})` },
                  { value: "BARU", label: `Baharu (${baru.length})` },
                  { value: "MASALAH", label: `Bermasalah (${bermasalah.length})` },
                ]}
              />
              <ul className="flex max-h-80 flex-col divide-y divide-slate-200 overflow-y-auto rounded-2xl bg-input/60">
                {shown.map((row) => (
                  <li key={row.baris} className="flex items-start gap-3 px-3 py-2.5">
                    <span className="w-8 shrink-0 pt-0.5 text-xs text-muted">#{row.baris}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{row.pelajar.nama || "—"}</p>
                      <p className="text-sm text-muted">
                        <span className="font-mono">{row.pelajar.no_maktab || "—"}</span>
                        {row.pelajar.rumah_sukan && ` · ${row.pelajar.rumah_sukan}`}
                        {row.pelajar.kelas && ` · ${row.pelajar.kelas}`}
                      </p>
                      {row.masalah.length > 0 && <p className="text-sm text-red-800">{row.masalah.join("; ")}</p>}
                    </div>
                    <ClayBadge tone={STATUS[row.status].tone} className="shrink-0">
                      {STATUS[row.status].label}
                    </ClayBadge>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </ClayModal>
  );
}
