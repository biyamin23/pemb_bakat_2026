import { Suspense } from "react";
import { ModulePlaceholder } from "@/components/layout/ModulePlaceholder";

/**
 * Catch-all for modules not built yet. Real pages added in later phases
 * (e.g. dashboard/laporan/page.tsx) take precedence over this route.
 * Suspense lets the pathname-dependent content stream in after prerendering.
 */
export default function ModulePage() {
  return (
    <Suspense fallback={null}>
      <ModulePlaceholder />
    </Suspense>
  );
}
