/**
 * Public Supabase settings. Both values are safe to expose to the browser;
 * the service role key never goes in NEXT_PUBLIC_* variables.
 */
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Chybí NEXT_PUBLIC_SUPABASE_URL nebo NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Zkopíruj .env.example do .env.local.",
    );
  }
  return { url, key };
}
