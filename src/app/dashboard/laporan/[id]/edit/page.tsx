import { Suspense } from "react";
import { EditLaporan } from "@/components/laporan/EditLaporan";

/** Edit a DRAF or PERLU_PEMBETULAN report. */
export default function EditLaporanPage() {
  return (
    <Suspense fallback={null}>
      <EditLaporan />
    </Suspense>
  );
}
