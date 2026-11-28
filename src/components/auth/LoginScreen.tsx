"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, GraduationCap, LogIn, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { ClayButton } from "@/components/ui/ClayButton";
import { ClayCard } from "@/components/ui/ClayCard";
import { ClayInput } from "@/components/ui/ClayInput";
import { ROLE_LABELS } from "@/lib/permissions";
import { IS_MOCK_PROVIDER, repository } from "@/lib/repositories";
import type { Role } from "@/lib/types";

interface DemoAccount {
  no_gaji: string;
  nama: string;
  roles: Role[];
}

async function loadDemoAccounts(): Promise<DemoAccount[]> {
  const [users, roles] = await Promise.all([
    repository.list("Users", (u) => u.aktif),
    repository.list("User_Roles"),
  ]);
  return users.map((u) => ({
    no_gaji: u.no_gaji,
    nama: u.nama,
    roles: roles.filter((r) => r.user_id === u.user_id).map((r) => r.role),
  }));
}

export function LoginScreen() {
  const { status, login } = useAuth();
  const router = useRouter();
  const [noGaji, setNoGaji] = useState("");
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    if (status === "authenticated") router.replace("/dashboard");
  }, [status, router]);

  useEffect(() => {
    if (!IS_MOCK_PROVIDER) return;
    let active = true;
    loadDemoAccounts().then((accounts) => {
      if (active) setDemoAccounts(accounts);
    });
    return () => {
      active = false;
    };
  }, []);

  async function signIn(value: string) {
    setSubmitting(true);
    setError(undefined);
    const result = await login(value);
    if (result.ok) {
      router.push("/dashboard");
    } else {
      setError(result.error);
      setSubmitting(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void signIn(noGaji);
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-10">
      <header className="flex flex-col items-center gap-3 text-center">
        <span className="clay-card flex size-20 items-center justify-center rounded-full">
          <GraduationCap aria-hidden className="size-10 text-primary" />
        </span>
        <div>
          <h1 className="text-2xl font-bold">Pembangunan Bakat MRSM</h1>
          <p className="mt-1 text-muted">Sistem Pengurusan Kokurikulum</p>
        </div>
      </header>

      <ClayCard as="section" aria-labelledby="login-title" className="flex flex-col gap-5">
        <h2 id="login-title" className="text-lg font-bold">
          Log Masuk
        </h2>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <ClayInput
            label="No Gaji"
            name="no_gaji"
            value={noGaji}
            onChange={(e) => setNoGaji(e.target.value)}
            placeholder="Contoh: 100101"
            autoComplete="username"
            autoCapitalize="characters"
            spellCheck={false}
            hint="Gunakan No Gaji yang didaftarkan oleh pentadbir."
            error={error}
            disabled={submitting}
          />
          <ClayButton
            type="submit"
            fullWidth
            loading={submitting || status === "authenticated"}
            icon={<LogIn aria-hidden className="size-5" />}
          >
            Masuk
          </ClayButton>
        </form>
      </ClayCard>

      {IS_MOCK_PROVIDER && demoAccounts.length > 0 && (
        <ClayCard as="section" padded={false}>
          <details className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-5 font-semibold focus-visible:outline-3 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
              <span>
                Akaun Demo <span className="text-sm font-normal text-muted">(mod mock)</span>
              </span>
              <ChevronDown aria-hidden className="size-5 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <ul className="flex flex-col gap-2 px-3 pb-4">
              {demoAccounts.map((account) => (
                <li key={account.no_gaji}>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setNoGaji(account.no_gaji);
                      void signIn(account.no_gaji);
                    }}
                    className="flex min-h-11 w-full items-start gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-input focus-visible:outline-3 focus-visible:outline-primary disabled:opacity-60"
                  >
                    <UserRound aria-hidden className="mt-0.5 size-5 shrink-0 text-muted" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{account.nama}</span>
                      <span className="block text-sm text-muted">
                        {account.no_gaji} · {account.roles.map((r) => ROLE_LABELS[r]).join(" + ")}
                      </span>
                    </span>
                    {account.roles.length > 1 && (
                      <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
                        Multi-role
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </ClayCard>
      )}
    </main>
  );
}
