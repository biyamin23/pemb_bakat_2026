import { Suspense } from "react";
import type { Metadata } from "next";
import { LaporanCetak } from "@/components/laporan/LaporanCetak";

export const metadata: Metadata = { title: "Laporan Pertemuan · Pembangunan Bakat MRSM" };

/** Printable A4 official report, outside the dashboard shell so nothing but the report prints. */
export default function CetakLaporanPage() {
  return (
    <Suspense fallback={null}>
      <LaporanCetak />
    </Suspense>
  );
}
