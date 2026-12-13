import type { RiskLevel } from "@/types/database";

/**
 * Single source of truth for all agent tools and their risk levels.
 * Adding a new tool requires registering it here; unregistered tools are rejected.
 */
export const TOOL_RISK = {
  match_scholarships: "rendah",
  check_documents: "rendah",
  build_checklist: "rendah",
  draft_essay: "rendah",
  schedule_reminder: "rendah",
  send_reminder: "rendah",
  mark_scholarship_expired: "rendah",
  finalize_essay: "tinggi",
  finalize_application: "tinggi",
  delete_user_data: "tinggi",
} as const satisfies Record<string, RiskLevel>;

export type ToolName = keyof typeof TOOL_RISK;

export const TOOL_LABELS: Record<ToolName, string> = {
  match_scholarships: "Pencocokan Beasiswa",
  check_documents: "Pemeriksaan Dokumen",
  build_checklist: "Penyusunan Checklist Berkas",
  draft_essay: "Pembuatan Draf Esai",
  schedule_reminder: "Penjadwalan Pengingat",
  send_reminder: "Pengiriman Pengingat",
  mark_scholarship_expired: "Tandai Beasiswa Kedaluwarsa",
  finalize_essay: "Finalisasi Esai",
  finalize_application: "Finalisasi Pengajuan Beasiswa",
  delete_user_data: "Hapus Data Pengguna",
};

export function isValidToolName(tool: string): tool is ToolName {
  return Object.prototype.hasOwnProperty.call(TOOL_RISK, tool);
}

export function getToolRisk(tool: string): RiskLevel {
  if (!isValidToolName(tool)) {
    throw new Error(`Unregistered agent tool: "${tool}"`);
  }
  return TOOL_RISK[tool];
}
