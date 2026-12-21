import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type Network, type PostFormat, type TextOption } from "@/lib/domain";

/**
 * Caption suggestions for "Upravit text" (18), written by Claude from the post's brief, its photo
 * and the brand's style (Nastavení → Profil značky). Runs only on the server, with ANTHROPIC_API_KEY.
 */

const MODEL = "claude-opus-5-5";

/** Whether the app has a Claude API key; without one "Upravit text" is not offered. */
export function aiTextsEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** Character limits of the networks' captions (the editor counts the same). */
export const CAPTION_LIMIT: Record<Network, number> = { instagram: 2200, facebook: 63206, linkedin: 3000, tiktok: 2200 };

const NETWORK_HABITS: Record<Network, string> = {
  instagram: "Instagram: krátký úvod, který zaujme v prvním řádku (zbytek se schová pod „…více“), osobní tón, nanejvýš 3–5 relevantních hashtagů na konci, emoji jen střídmě.",
  facebook: "Facebook: přirozený tón jako v rozhovoru, 1–3 krátké odstavce, nanejvýš 1–2 hashtagy, výzva ke komentáři nebo sdílení.",
  linkedin: "LinkedIn (firemní stránka): věcný a profesionální tón, první dva řádky nesou hlavní myšlenku, krátké odstavce, hodnota pro čtenáře, nanejvýš 3 hashtagy na konci.",
  tiktok: "TikTok: velmi krátký popis (1–2 věty), hovorový tón, 2–4 hashtagy.",
};

const TONE: Record<string, string> = {
  friendly: "přátelský a lidský",
  factual: "věcný a srozumitelný",
  playful: "hravý, s nadsázkou",
};

export type CaptionRequest = {
  brand: string;
  style: { address: "ty" | "vy"; tone: string };
  network: Network;
  format: string;
  title: string;
  brief: string;
  /** The text the variant has now ("" when there is none yet). */
  current: string;
  /** Texts of the post's other networks, for consistency. */
  others: { network: Network; caption: string }[];
  /** The post's first photo, when it has one. */
  image?: { url: string; mimeType: string };
};

const Suggestions = z.object({
  options: z
    .array(
      z.object({
        title: z.string().describe("Krátký název přístupu, 2–4 slova, např. „Otázka pro publikum“ nebo „Praktický tip“."),
        action: z.string().describe("Popisek tlačítka, které text použije, např. „Použít otázku“ nebo „Použít praktický tip“. Nanejvýš 4 slova."),
        text: z.string().describe("Hotový text příspěvku pro danou síť."),
        note: z.string().describe("Jedna věta, co tato verze dělá jinak."),
      }),
    )
    .describe("Tři různé verze textu."),
});

const SYSTEM = `Jsi zkušený copywriter sociálních sítí, který píše česky pro firemní profily značek.
Napíšeš tři výrazně odlišné verze textu jednoho příspěvku, aby si autor mohl vybrat (např. otázka pro publikum, praktický tip, příběh ze zákulisí, věcné shrnutí). Každá verze stojí sama o sobě a je hotová k vydání.

Pravidla:
- Piš spisovnou, přirozenou češtinou bez anglicismů tam, kde existuje běžné české slovo.
- Drž se faktů ze zadání a z fotky. Nevymýšlej ceny, data, místa, jména ani slevy, které v zadání nejsou.
- Respektuj oslovení a tón značky a zvyklosti dané sítě.
- Nepoužívej uvozovky kolem celého textu ani nadpisy typu „Verze 1“.
- Pokud příspěvek už text má, ber ho jako výchozí bod a nabídni lepší varianty, ne jeho kopii.`;

/** Asks Claude for three captions; throws when the API fails or declines. */
export async function suggestCaptions(input: CaptionRequest): Promise<TextOption[]> {
  const client = new Anthropic();
  const format = POST_FORMAT_LABEL[input.format as PostFormat] ?? input.format;
  const limit = CAPTION_LIMIT[input.network];
  const lines = [
    `Značka: ${input.brand}`,
    `Oslovení čtenářů: ${input.style.address === "ty" ? "tykat (ty, tvůj)" : "vykat (vy, váš)"}`,
    `Tón značky: ${TONE[input.style.tone] ?? input.style.tone}`,
    `Síť a formát: ${NETWORK_LABEL[input.network]}, ${format}`,
    NETWORK_HABITS[input.network],
    `Délka: nanejvýš ${Math.min(limit, input.network === "tiktok" ? 300 : 1200)} znaků.`,
    "",
    `Název příspěvku: ${input.title || "(bez názvu)"}`,
    `Zadání: ${input.brief.trim() || "(bez zadání, vycházej z názvu a fotky)"}`,
    `Současný text: ${input.current.trim() || "(zatím žádný)"}`,
    ...input.others.filter((o) => o.caption.trim()).map((o) => `Text pro ${NETWORK_LABEL[o.network]} (pro soulad, nekopíruj): ${o.caption}`),
  ];

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (input.image) {
    const picture = await imageBlock(input.image);
    if (picture) content.push(picture);
  }
  content.push({ type: "text", text: lines.join("\n") });

  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(Suggestions) },
    system: SYSTEM,
    messages: [{ role: "user", content }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude declined to write the captions.");
  const parsed = response.parsed_output;
  if (!parsed?.options.length) throw new Error(`No captions (stop: ${response.stop_reason}).`);

  const stamp = Date.now().toString(36);
  return parsed.options.slice(0, 3).map((o, i) => ({
    id: `ai-${stamp}-${i}`,
    title: o.title.trim(),
    action: o.action.trim(),
    text: o.text.trim().slice(0, limit),
    note: o.note.trim(),
  }));
}

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);

/** The photo as a base64 block (the storage URL may not be reachable from outside); skipped when too big. */
async function imageBlock(image: { url: string; mimeType: string }): Promise<Anthropic.Beta.BetaImageBlockParam | null> {
  if (!IMAGE_TYPES.has(image.mimeType)) return null;
  try {
    const res = await fetch(image.url);
    if (!res.ok) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > 5 * 1024 * 1024) return null;
    return {
      type: "image",
      source: { type: "base64", media_type: image.mimeType as "image/jpeg", data: bytes.toString("base64") },
    };
  } catch {
    return null;
  }
}
