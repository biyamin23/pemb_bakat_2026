import { Suspense } from "react";
import { LaporanDetail } from "@/components/laporan/LaporanDetail";

/** Review view of a report: the same detail page, reached from the Semakan list. */
export default function SemakanDetailPage() {
  return (
    <Suspense fallback={null}>
      <LaporanDetail />
    </Suspense>
  );
}
