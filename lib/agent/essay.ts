import { createGroq } from "@ai-sdk/groq";
import { generateText } from "ai";
import type { Profile, Scholarship } from "@/types/database";

const GROQ_ESSAY_MODEL = "openai/gpt-oss-20b";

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

/**
 * Drafts a scholarship motivation essay grounded strictly in the student's
 * real profile and the scholarship's official description.
 */
export async function generateEssayDraft(params: {
  profile: Profile;
  scholarship: Scholarship;
}): Promise<string> {
  const { profile, scholarship } = params;

  const fallbackDraft = [
    `Kepada Tim Seleksi ${scholarship.nama},`,
    "",
    `Perkenalkan, saya ${profile.nama ?? "[isi nama lengkap]"}, mahasiswa program studi ${profile.jurusan ?? "[isi jurusan]"} di ${profile.kampus ?? "[isi nama kampus]"} (semester ${profile.semester ?? "[isi semester]"}, IPK ${profile.ipk !== null ? profile.ipk.toFixed(2) : "[isi IPK]"}).`,
    "",
    `Saya mengajukan diri untuk mengikuti seleksi ${scholarship.nama} yang diselenggarakan oleh ${scholarship.penyelenggara}. [Isi alasan ketertarikan pada program beasiswa ini dan kaitannya dengan rencana studi Anda].`,
    "",
    profile.prestasi.length > 0
      ? `Selama menempuh pendidikan, beberapa pencapaian yang pernah saya raih antara lain: ${profile.prestasi.join(", ")}. [Jelaskan pembelajaran dari pengalaman tersebut].`
      : "[Isi pengalaman organisasi, proyek, atau prestasi relevan yang pernah Anda ikuti].",
    "",
    `Besar harapan saya untuk dapat berkontribusi dan berkembang melalui ${scholarship.nama}. Terima kasih atas perhatian dan kesempatan yang diberikan.`,
  ].join("\n");

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return fallbackDraft;
  }

  const groq = createGroq({ apiKey });
  const contextPayload = {
    profil: {
      nama: profile.nama,
      kampus: profile.kampus,
      jurusan: profile.jurusan,
      semester: profile.semester,
      ipk: profile.ipk,
      daerah_asal: profile.daerah_asal,
      prestasi: profile.prestasi,
    },
    beasiswa: {
      nama: scholarship.nama,
      penyelenggara: scholarship.penyelenggara,
      deskripsi: scholarship.deskripsi,
    },
  };

  let attempt = 0;
  while (attempt <= 2) {
    try {
      const { text } = await generateText({
        model: groq(GROQ_ESSAY_MODEL),
        temperature: 0.4,
        maxOutputTokens: 1600,
        prompt: [
          "Tulis draf esai motivasi pendaftaran beasiswa dalam bahasa Indonesia yang rapi, tulus, dan terstruktur (3-4 paragraf).",
          "Aturan ketat:",
          "1. Gunakan HANYA fakta dari profil JSON di bawah (nama, kampus, jurusan, semester, IPK, daerah_asal, prestasi).",
          "2. JANGAN pernah mengarang prestasi, organisasi, atau pengalaman yang tidak ada di profil.",
          "3. Jika butuh detail tambahan yang belum ada di profil (misal pengalaman organisasi atau rencana kontribusi spesifik), tulis placeholder jelas seperti [isi pengalaman organisasi] atau [isi rencana kontribusi].",
          JSON.stringify(contextPayload),
        ].join("\n\n"),
      });

      const cleaned = text.trim();
      if (cleaned.length >= 80) {
        return cleaned;
      }
      return fallbackDraft;
    } catch (err) {
      if (attempt >= 2 || !isRateLimitError(err)) {
        return fallbackDraft;
      }
      await new Promise((r) => setTimeout(r, 1500 * Math.pow(2, attempt)));
      attempt += 1;
    }
  }

  return fallbackDraft;
}
