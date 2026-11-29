"use client";

import { AdminFrame } from "@/components/admin/AdminFrame";
import { useActor } from "@/components/auth/AuthContext";
import { LaporanForm } from "@/components/laporan/LaporanForm";

/** New Laporan Pertemuan for the Penasihat's active unit. */
export default function LaporanBaruPage() {
  const actor = useActor();
  return <AdminFrame permission="laporan:fill">{actor && <LaporanForm key={actor.unitId} actor={actor} />}</AdminFrame>;
}
