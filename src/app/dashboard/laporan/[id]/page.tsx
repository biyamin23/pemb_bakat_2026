import { Suspense } from "react";
import { LaporanDetail } from "@/components/laporan/LaporanDetail";

/** Laporan Pertemuan detail. Suspense lets the id-dependent content stream in after prerendering. */
export default function LaporanDetailPage() {
  return (
    <Suspense fallback={null}>
      <LaporanDetail />
    </Suspense>
  );
}
