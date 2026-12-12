import { createClient } from "@supabase/supabase-js";

/**
 * Creates a privileged Supabase client using SUPABASE_SECRET_KEY (bypasses RLS).
 * SERVER ONLY: never import this file in Client Components or expose it to the browser.
 * Every query using this client must explicitly filter by user_id.
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createAdminClient must only be called on the server");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in environment"
    );
  }

  return createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
