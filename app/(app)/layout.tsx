import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/app/(app)/actions";
import { AppNav } from "@/components/app-nav";

async function AppShell({ children }: { children: React.ReactNode }) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { count: pendingApprovalsCount }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("nama, role")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("agent_actions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "pending"),
    ]);

  const displayName = profile?.nama || user.email || "Mahasiswa";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppNav
        displayName={displayName}
        isAdmin={profile?.role === "admin"}
        pendingApprovalsCount={pendingApprovalsCount ?? 0}
        signOutAction={signOutAction}
      />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-24 sm:pt-7 md:pb-10">
        {children}
      </main>
    </div>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Memuat sesi...
        </div>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
