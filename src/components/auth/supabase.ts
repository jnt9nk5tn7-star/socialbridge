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
      return "E-mail nebo heslo nesedí. Zkontroluj je a zkus to znovu.";
    case "email_not_confirmed":
      return "E-mail zatím není ověřený. Dokonči prosím ověření kódem z e-mailu.";
    case "user_already_exists":
    case "email_exists":
      return "Účet s tímto e-mailem už existuje. Přihlas se nebo si obnov heslo.";
    case "weak_password":
      return "Heslo je příliš slabé. Použij alespoň 8 znaků, ideálně i číslice.";
    case "otp_expired":
      return "Platnost kódu vypršela. Vyžádej si prosím nový kód.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Příliš mnoho pokusů za krátkou dobu. Zkus to prosím za chvíli.";
    case "same_password":
      return "Nové heslo musí být jiné než to původní.";
    case "validation_failed":
      return "Zkontroluj prosím zadané údaje.";
  }
  if (error?.status === 0 || error?.message?.includes("fetch")) {
    return "Nepodařilo se spojit se serverem. Zkontroluj připojení a zkus to znovu.";
  }
  return "Něco se nepovedlo. Zkus to prosím znovu.";
}

export const MIN_PASSWORD = 8;
