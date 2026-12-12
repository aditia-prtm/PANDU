import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/app/(app)/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

async function AdminShell({ children }: { children: React.ReactNode }) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("nama, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col bg-muted/20">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-6">
            <Link
              href="/admin/scholarships"
              className="flex items-center gap-2 text-lg font-bold tracking-tight"
            >
              Pandu
              <Badge variant="secondary">Admin</Badge>
            </Link>
            <nav className="flex items-center gap-4 text-sm font-medium">
              <Link
                href="/admin/scholarships"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Kelola Beasiswa
              </Link>
              <Link
                href="/scholarships"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Katalog Publik
              </Link>
              <Link
                href="/dashboard"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Dasbor
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden max-w-[160px] truncate text-sm text-muted-foreground sm:inline">
              {profile.nama || user.email}
            </span>
            <form action={signOutAction}>
              <Button type="submit" variant="outline" size="sm">
                Keluar
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Memeriksa akses admin...
        </div>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
