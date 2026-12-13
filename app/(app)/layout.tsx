import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/app/(app)/actions";
import { AppNav } from "@/components/app-nav";
import { MotionProvider } from "@/components/landing/motion-provider";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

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
    <MotionProvider>
      <div className="pandu-canvas flex min-h-screen flex-col text-[#EEF1F6]">
        <AppNav
          displayName={displayName}
          isAdmin={profile?.role === "admin"}
          pendingApprovalsCount={pendingApprovalsCount ?? 0}
          signOutAction={signOutAction}
        />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-24 pb-28 sm:px-6 sm:pt-28 md:pb-14">
          {children}
        </main>
      </div>
    </MotionProvider>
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
