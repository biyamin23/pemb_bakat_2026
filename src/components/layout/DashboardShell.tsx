"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { BottomNav } from "@/components/ui/BottomNav";
import { MobileHeader } from "./MobileHeader";
import { Sidebar } from "./Sidebar";

/** Signed-in frame: sidebar (md+), sticky header, page content, bottom nav (mobile). */
export function DashboardShell({ children }: { children: ReactNode }) {
  const { status, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "anonymous") router.replace("/");
  }, [status, router]);

  async function handleLogout() {
    await logout();
    router.replace("/");
  }

  // Children always render (Next.js validates the page segment for instant navigation);
  // pages render nothing until there is a signed-in user.
  if (status !== "authenticated") {
    return (
      <div className="flex flex-1 flex-col">
        <div role="status" className="flex flex-1 items-center justify-center gap-3 text-muted">
          <Loader2 aria-hidden className="size-6 animate-spin" />
          Memuatkan…
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col md:pl-72">
      <Sidebar onLogout={handleLogout} />
      <MobileHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-32 pt-2 md:px-8 md:pb-10">{children}</main>
      <BottomNav onLogout={handleLogout} />
    </div>
  );
}
