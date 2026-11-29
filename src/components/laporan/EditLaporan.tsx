"use client";

import { useParams } from "next/navigation";
import { AdminFrame } from "@/components/admin/AdminFrame";
import { useActor } from "@/components/auth/AuthContext";
import { LaporanForm } from "./LaporanForm";

/** Loads the report id from the URL and opens it in the form (Penasihat of the unit only). */
export function EditLaporan() {
  const { id } = useParams<{ id: string }>();
  const actor = useActor();
  return <AdminFrame permission="laporan:fill">{actor && <LaporanForm key={id} actor={actor} laporanId={id} />}</AdminFrame>;
}
