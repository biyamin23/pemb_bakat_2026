"use client";

import { Users } from "lucide-react";
import type { Pelajar } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

interface AttendanceChecklistProps {
  members: Pick<Pelajar, "no_maktab" | "nama">[];
  /** No Maktab of members marked absent. Everyone else counts as present. */
  absent: ReadonlySet<string>;
  onChange: (absent: Set<string>) => void;
}

/** All members start ticked as present; untick only those absent. Live "8 / 10 Hadir" counter. */
export function AttendanceChecklist({ members, absent, onChange }: AttendanceChecklistProps) {
  const hadir = members.length - members.filter((m) => absent.has(m.no_maktab)).length;

  function toggle(no: string) {
    const next = new Set(absent);
    if (next.has(no)) next.delete(no);
    else next.add(no);
    onChange(next);
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <legend className="text-sm font-semibold">Kehadiran ahli</legend>
        <p aria-live="polite" className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800 tabular-nums" data-testid="kaunter-hadir">
          {hadir} / {members.length} Hadir
        </p>
      </div>
      {members.length === 0 ? (
        <p className="flex items-center gap-2 rounded-2xl bg-input px-4 py-3 text-sm text-muted">
          <Users aria-hidden className="size-4" /> Unit ini belum ada ahli. Daftar ahli dahulu di menu Ahli.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted">Semua ditanda hadir. Nyahtanda pelajar yang tidak hadir sahaja.</p>
          <ul className="flex flex-col divide-y divide-slate-200 rounded-2xl bg-input/60">
            {members.map((m) => {
              const present = !absent.has(m.no_maktab);
              return (
                <li key={m.no_maktab}>
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2">
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-[var(--primary-to)]"
                      checked={present}
                      onChange={() => toggle(m.no_maktab)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-sm font-semibold", !present && "text-muted line-through")}>{m.nama}</span>
                      <span className="block font-mono text-xs text-muted">{m.no_maktab}</span>
                    </span>
                    <span className={cn("text-xs font-semibold", present ? "text-emerald-800" : "text-red-800")}>
                      {present ? "Hadir" : "Tidak hadir"}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </fieldset>
  );
}
