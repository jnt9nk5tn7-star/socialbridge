"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { PROFILE_OPTIONS, TEAM_OPTIONS, type InquiryInput } from "@/components/marketing/inquiry/options";

export type InquiryResult = { ok: true } | { ok: false; message: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Stores an inquiry for the annual subscription (Figma 20–23, M08–M08d).
 * Writes to public.inquiries (migration in PR #4): visitors may only insert, and
 * status and source keep their defaults.
 */
export async function submitInquiry(input: InquiryInput): Promise<InquiryResult> {
  const name = input.name?.trim() ?? "";
  const email = input.email?.trim().toLowerCase() ?? "";
  const organization = input.organization?.trim() ?? "";

  if (!TEAM_OPTIONS.some((o) => o.value === input.teamSize) || !PROFILE_OPTIONS.some((o) => o.value === input.profiles)) {
    return { ok: false, message: "Vyberte velikost týmu a počet profilů." };
  }
  if (!name || !organization || !EMAIL.test(email) || name.length > 200 || organization.length > 200 || email.length > 320) {
    return { ok: false, message: "Doplňte jméno, organizaci a platný pracovní e-mail." };
  }

  let supabase: SupabaseClient;
  try {
    // The inquiries table is not in the generated types yet.
    supabase = (await createClient()) as unknown as SupabaseClient;
  } catch {
    return { ok: false, message: "Poptávky zatím nejde odeslat: aplikace nemá připojený Supabase projekt." };
  }

  const { error } = await supabase.from("inquiries").insert({
    team_size: input.teamSize,
    profile_count: input.profiles,
    contact_name: name,
    contact_email: email,
    organization,
  });
  if (error) {
    console.error("submitInquiry", error);
    return { ok: false, message: "Poptávku se nepodařilo odeslat. Zkuste to prosím za chvíli znovu." };
  }
  return { ok: true };
}
