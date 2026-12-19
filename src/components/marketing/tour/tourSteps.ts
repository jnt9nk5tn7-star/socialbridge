/** "Ukázka produktu": five steps of one post, frames 02–06 (desktop) and M03–M07 (mobile). */
export type TourStep = {
  slug: string;
  label: string;
  title: [string, string];
  body: string;
  note: string;
  cta: { href: string; label: string };
};

export const TOUR_STEPS: TourStep[] = [
  {
    slug: "kalendar",
    label: "Kalendář",
    title: ["Vyberte den", "pro příspěvek."],
    body: "V měsíčním plánu najdete volný pátek. Stačí otevřít 18. prosince a přidat námět „Noc pod hvězdami“.",
    note: "Z měsíce přepnete na konkrétní týden i celý kvartál.",
    cta: { href: "/ukazka/obsah", label: "Připravit obsah" },
  },
  {
    slug: "obsah",
    label: "Obsah",
    title: ["Jeden námět,", "dvě podoby."],
    body: "Na Instagram připravíte krátký Reel. Na LinkedIn vyberete fotku ze stejné výpravy a doplníte příběh týmu.",
    note: "Náhled vedle textu ukáže, co lidé na každé síti uvidí.",
    cta: { href: "/ukazka/terminy", label: "Vybrat termíny" },
  },
  {
    slug: "terminy",
    label: "Termíny",
    title: ["Každá síť má", "svůj čas."],
    body: "U podobných příspěvků fungovala na LinkedInu devátá ráno. Lidé na Instagramu si Reels častěji ukládali v sedm večer.",
    note: "Vyberte oba návrhy, jen jeden nebo si ponechte vlastní čas.",
    cta: { href: "/ukazka/schvaleni", label: "Předat ke schválení" },
  },
  {
    slug: "schvaleni",
    label: "Schválení",
    title: ["Víte, na koho", "se čeká."],
    body: "Jakub může schválit obě varianty najednou. Pokud má připomínku jen k Reelu, fotka na LinkedIn vyjde podle plánu.",
    note: "Na časové ose vidíte odpovědnost, termín i změny.",
    cta: { href: "/ukazka/vysledky", label: "Porovnat výsledky" },
  },
  {
    slug: "vysledky",
    label: "Výsledky",
    title: ["Co zopakovat", "příště?"],
    body: "Po 72 hodinách porovnáte obě varianty s podobným obsahem. Reel získal víc uložení než obvykle. U fotky zbývá prostor zlepšit prokliky.",
    note: "U dalšího Reelu můžete otestovat jinou výzvu k uložení.",
    cta: { href: "/poptavka", label: "Získat nabídku" },
  },
];

export function tourHref(index: number) {
  return index === 0 ? "/ukazka" : `/ukazka/${TOUR_STEPS[index].slug}`;
}
