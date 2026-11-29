import Image from "next/image";
import { cn } from "@/lib/utils/cn";

/** MRSM crest (public/logo-mrsm.webp, 480×365, transparent). Size it with a height class. */
export function Logo({ className, alt = "Logo Maktab Rendah Sains MARA", priority }: { className?: string; alt?: string; priority?: boolean }) {
  return (
    <Image
      src="/logo-mrsm.webp"
      alt={alt}
      width={480}
      height={365}
      priority={priority}
      // Already compressed (34 KB); serve as-is so it stays sharp in print.
      unoptimized
      // Default height only when the caller sets none (classes are joined, not merged).
      className={cn("w-auto", className?.match(/\bh-/) ? null : "h-12", className)}
    />
  );
}
