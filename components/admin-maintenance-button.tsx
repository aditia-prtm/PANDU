"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { runDailyMaintenanceAdminAction } from "@/app/(admin)/admin/scholarships/actions";
import { Button } from "@/components/ui/button";

export function AdminMaintenanceButton() {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleRun() {
    setRunning(true);
    setMessage(null);
    const res = await runDailyMaintenanceAdminAction();
    setRunning(false);
    setMessage(res.message);
    router.refresh();
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="rounded-full"
        disabled={running}
        onClick={handleRun}
      >
        <RefreshCw className={`size-3.5 ${running ? "animate-spin" : ""}`} />
        {running ? "Menjalankan..." : "Jalankan Cron Harian"}
      </Button>
      {message && (
        <p className="text-xs text-muted-foreground">{message}</p>
      )}
    </div>
  );
}
