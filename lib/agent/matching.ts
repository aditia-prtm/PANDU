import { createGroq } from "@ai-sdk/groq";
import { generateText } from "ai";
import { z } from "zod";
import { normalizeSyarat } from "@/lib/format";
import { DOC_TYPE_LABELS } from "@/lib/validators/scholarship";
import type { DocType, Profile, Scholarship } from "@/types/database";

const GROQ_MATCH_MODEL = "openai/gpt-oss-20b";

const DAERAH_ALIASES: string[][] = [
  ["sumsel", "sumatera selatan"],
  ["sumut", "sumatera utara"],
  ["sumbar", "sumatera barat"],
  ["jabar", "jawa barat"],
  ["jateng", "jawa tengah"],
  ["jatim", "jawa timur"],
  ["sulsel", "sulawesi selatan"],
  ["sulut", "sulawesi utara"],
  ["kaltim", "kalimantan timur"],
  ["kalsel", "kalimantan selatan"],
  ["kalbar", "kalimantan barat"],
  ["dki jakarta", "jakarta"],
  ["diy", "yogyakarta", "di yogyakarta"],
  ["ntb", "nusa tenggara barat"],
  ["ntt", "nusa tenggara timur"],
];

export interface MatchEvaluation {
  scholarship: Scholarship;
  eligible: boolean;
  score: number;
  ineligibleReasons: string[];
  missingDocs: DocType[];
  matchedDocs: DocType[];
  alasanKecocokan: string;
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

function matchesDaerah(userDaerah: string, requiredList: string[]): boolean {
  const userNorm = normalizeText(userDaerah);
  const userGroup = DAERAH_ALIASES.find((group) =>
    group.some((alias) => userNorm.includes(alias))
  );

  return requiredList.some((req) => {
    const reqNorm = normalizeText(req);
    if (userNorm.includes(reqNorm) || reqNorm.includes(userNorm)) {
      return true;
    }
    if (userGroup) {
      return userGroup.some((alias) => reqNorm.includes(alias));
    }
    return false;
  });
}

function isPastDeadline(deadline: string | null): boolean {
  if (!deadline) return false;
  const today = new Date().toISOString().slice(0, 10);
  return deadline < today;
}

function buildFallbackReason(
  profile: Profile,
  evaluation: Omit<MatchEvaluation, "alasanKecocokan">
): string {
  const syarat = normalizeSyarat(evaluation.scholarship.syarat);
  const parts: string[] = [];

  if (!evaluation.eligible) {
    return evaluation.ineligibleReasons.join("; ");
  }

  if (syarat.min_ipk !== undefined && profile.ipk !== null) {
    parts.push(
      `IPK kamu (${profile.ipk.toFixed(2)}) memenuhi syarat minimal ${syarat.min_ipk.toFixed(2)}`
    );
  }
  if (syarat.max_semester !== undefined && profile.semester !== null) {
    parts.push(
      `semester ${profile.semester} masuk batas maksimal semester ${syarat.max_semester}`
    );
  }
  if (syarat.daerah && syarat.daerah.length > 0 && profile.daerah_asal) {
    parts.push(`domisili ${profile.daerah_asal} sesuai syarat daerah`);
  }

  if (evaluation.missingDocs.length === 0 && syarat.berkas?.length) {
    parts.push("seluruh berkas wajib sudah tersedia di brankas");
  } else if (evaluation.missingDocs.length > 0) {
    const missingLabels = evaluation.missingDocs
      .map((d) => DOC_TYPE_LABELS[d] ?? d)
      .join(", ");
    parts.push(`perlu melengkapi berkas: ${missingLabels}`);
  }

  if (parts.length === 0) {
    return "Profilmu memenuhi kriteria dasar beasiswa ini.";
  }

  const sentence = parts.join(", ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + ".";
}

/**
 * Evaluates a single scholarship against a user's profile and uploaded documents
 * using deterministic hard filters on `syarat`.
 */
export function evaluateScholarshipMatch(
  profile: Profile,
  scholarship: Scholarship,
  userDocTypes: Set<DocType>
): Omit<MatchEvaluation, "alasanKecocokan"> {
  const syarat = normalizeSyarat(scholarship.syarat);
  const ineligibleReasons: string[] = [];

  if (isPastDeadline(scholarship.deadline)) {
    ineligibleReasons.push("Batas pendaftaran sudah lewat");
  }

  if (syarat.min_ipk !== undefined) {
    if (profile.ipk === null) {
      ineligibleReasons.push(
        `IPK belum diisi (syarat minimal ${syarat.min_ipk.toFixed(2)})`
      );
    } else if (profile.ipk < syarat.min_ipk) {
      ineligibleReasons.push(
        `IPK ${profile.ipk.toFixed(2)} di bawah syarat minimal ${syarat.min_ipk.toFixed(2)}`
      );
    }
  }

  if (syarat.max_semester !== undefined) {
    if (profile.semester === null) {
      ineligibleReasons.push(
        `Semester belum diisi (batas maksimal semester ${syarat.max_semester})`
      );
    } else if (profile.semester > syarat.max_semester) {
      ineligibleReasons.push(
        `Semester ${profile.semester} melebihi batas maksimal semester ${syarat.max_semester}`
      );
    }
  }

  if (syarat.daerah && syarat.daerah.length > 0) {
    if (!profile.daerah_asal) {
      ineligibleReasons.push(
        `Daerah asal belum diisi (khusus ${syarat.daerah.join(", ")})`
      );
    } else if (!matchesDaerah(profile.daerah_asal, syarat.daerah)) {
      ineligibleReasons.push(
        `Khusus daerah ${syarat.daerah.join(", ")} (domisili kamu: ${profile.daerah_asal})`
      );
    }
  }

  const requiredDocs = syarat.berkas ?? [];
  const matchedDocs = requiredDocs.filter((doc) => userDocTypes.has(doc));
  const missingDocs = requiredDocs.filter((doc) => !userDocTypes.has(doc));

  const eligible = ineligibleReasons.length === 0;

  if (!eligible) {
    return {
      scholarship,
      eligible: false,
      score: 0,
      ineligibleReasons,
      missingDocs,
      matchedDocs,
    };
  }

  // Deterministic score (50 base + up to 20 IPK + 10 semester + 20 docs)
  let score = 50;

  if (syarat.min_ipk !== undefined && profile.ipk !== null) {
    const margin = Math.max(0, profile.ipk - syarat.min_ipk);
    score += Math.min(20, Math.round(12 + margin * 10));
  } else {
    score += 15;
  }

  if (syarat.max_semester !== undefined && profile.semester !== null) {
    score += 10;
  } else {
    score += 8;
  }

  if (requiredDocs.length > 0) {
    score += Math.round((matchedDocs.length / requiredDocs.length) * 20);
  } else {
    score += 15;
  }

  return {
    scholarship,
    eligible: true,
    score: Math.min(100, score),
    ineligibleReasons: [],
    missingDocs,
    matchedDocs,
  };
}

// Simple in-memory cache to protect Groq free-tier rate limits
const reasonCache = new Map<string, string>();

const groqReasonSchema = z.record(z.string(), z.string());

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const msg = "message" in err ? String(err.message) : "";
  const status = "statusCode" in err ? Number(err.statusCode) : 0;
  return (
    status === 429 ||
    msg.includes("429") ||
    msg.toLowerCase().includes("rate limit")
  );
}

async function generateGroqReasonsBatch(
  profile: Profile,
  topMatches: Array<Omit<MatchEvaluation, "alasanKecocokan">>
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const uncached: Array<Omit<MatchEvaluation, "alasanKecocokan">> = [];

  for (const item of topMatches) {
    const key = `${profile.id}:${profile.updated_at}:${item.scholarship.id}:${item.score}:${item.missingDocs.join(",")}`;
    const cached = reasonCache.get(key);
    if (cached) {
      result.set(item.scholarship.id, cached);
    } else {
      uncached.push(item);
    }
  }

  if (uncached.length === 0 || !process.env.GROQ_API_KEY) {
    return result;
  }

  const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });
  const payload = {
    profil: {
      ipk: profile.ipk,
      semester: profile.semester,
      daerah_asal: profile.daerah_asal,
      jurusan: profile.jurusan,
    },
    kandidat: uncached.map((m) => ({
      id: m.scholarship.id,
      nama: m.scholarship.nama,
      skor: m.score,
      syarat: normalizeSyarat(m.scholarship.syarat),
      berkas_kurang: m.missingDocs.map((d) => DOC_TYPE_LABELS[d] ?? d),
    })),
  };

  let attempt = 0;
  while (attempt <= 2) {
    try {
      const { text } = await generateText({
        model: groq(GROQ_MATCH_MODEL),
        temperature: 0.1,
        maxOutputTokens: 900,
        prompt: [
          "Tulis alasan kecocokan singkat (1-2 kalimat bahasa Indonesia) untuk setiap id beasiswa berdasarkan data JSON berikut.",
          "Aturan ketat: hanya sebutkan angka/fakta yang ada di JSON (IPK, semester, daerah, berkas_kurang). Jangan mengarang syarat baru.",
          'Keluarkan HANYA JSON objek valid dengan format {"<id>": "<alasan>"}.',
          JSON.stringify(payload),
        ].join("\n\n"),
      });

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = groqReasonSchema.safeParse(JSON.parse(jsonMatch[0]));
        if (parsed.success) {
          for (const item of uncached) {
            const reason = parsed.data[item.scholarship.id]?.trim();
            if (reason) {
              const key = `${profile.id}:${profile.updated_at}:${item.scholarship.id}:${item.score}:${item.missingDocs.join(",")}`;
              reasonCache.set(key, reason);
              result.set(item.scholarship.id, reason);
            }
          }
        }
      }
      break;
    } catch (err) {
      if (attempt >= 2 || !isRateLimitError(err)) {
        break;
      }
      await new Promise((r) => setTimeout(r, 1200 * Math.pow(2, attempt)));
      attempt += 1;
    }
  }

  return result;
}

/**
 * Computes hard-filtered & scored scholarship recommendations for a user,
 * enriched with Groq-written explanations for the top eligible matches.
 */
export async function getScholarshipRecommendations(params: {
  profile: Profile;
  scholarships: Scholarship[];
  userDocTypes: Set<DocType>;
  topNForLlm?: number;
}): Promise<MatchEvaluation[]> {
  const { profile, scholarships, userDocTypes, topNForLlm = 5 } = params;

  const evaluated = scholarships.map((s) =>
    evaluateScholarshipMatch(profile, s, userDocTypes)
  );

  const eligibleSorted = evaluated
    .filter((e) => e.eligible)
    .sort((a, b) => b.score - a.score);

  const topForLlm = eligibleSorted.slice(0, topNForLlm);
  const llmReasons = await generateGroqReasonsBatch(profile, topForLlm);

  return evaluated
    .map((item) => ({
      ...item,
      alasanKecocokan:
        llmReasons.get(item.scholarship.id) ??
        buildFallbackReason(profile, item),
    }))
    .sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      return b.score - a.score;
    });
}
