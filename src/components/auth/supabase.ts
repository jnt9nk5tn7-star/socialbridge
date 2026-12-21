"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

let cached: SupabaseClient<Database> | null | undefined;

/**
 * Browser Supabase client, or null while the project has no Supabase keys
 * (.env.local missing). The screens then show a clear message instead of crashing.
 */
export function authClient(): SupabaseClient<Database> | null {
  if (cached !== undefined) return cached;
  try {
    cached = createClient();
  } catch {
    cached = null;
  }
  return cached;
}

export const NOT_CONFIGURED = "Přihlašování zatím není zapnuté: aplikace nemá připojený Supabase projekt.";

/** Czech text for Supabase Auth errors (https://supabase.com/docs/guides/auth/debugging/error-codes). */
export function authErrorText(error: { code?: string; message?: string; status?: number } | null | undefined) {
  switch (error?.code) {
    case "invalid_credentials":
      return "E-mail nebo heslo nesedí. Zkontrolujte je a zkuste to znovu.";
    case "email_not_confirmed":
      return "E-mail zatím není ověřený. Dokončete prosím ověření kódem z e-mailu.";
    case "user_already_exists":
    case "email_exists":
      return "Účet s tímto e-mailem už existuje. Přihlaste se nebo si obnovte heslo.";
    case "weak_password":
      return "Heslo je příliš slabé. Použijte alespoň 8 znaků, ideálně i číslice.";
    case "otp_expired":
      return "Platnost kódu vypršela. Vyžádejte si prosím nový kód.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Příliš mnoho pokusů za krátkou dobu. Zkuste to prosím za chvíli.";
    case "same_password":
      return "Nové heslo musí být jiné než to původní.";
    case "validation_failed":
      return "Zkontrolujte prosím zadané údaje.";
  }
  if (error?.status === 0 || error?.message?.includes("fetch")) {
    return "Nepodařilo se spojit se serverem. Zkontrolujte připojení a zkuste to znovu.";
  }
  return "Něco se nepovedlo. Zkuste to prosím znovu.";
}

export const MIN_PASSWORD = 8;
