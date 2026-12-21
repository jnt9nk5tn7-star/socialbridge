import { NetworkBadge } from "@/components/ui/NetworkBadge";
import type { Network } from "@/lib/domain";
import { Arrow, Eyebrow, Serif, TextLink, ThemedImage, WebButton } from "../primitives";

const NETWORKS: { id: Network; label: string }[] = [
  { id: "instagram", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "tiktok", label: "TikTok" },
];

/** "Podporované sítě" strip under the hero. */
export function Networks() {
  return (
    <section aria-label="Podporované sítě" className="bg-web-section">
      <div className="relative mx-auto hidden h-[146px] w-[1240px] xl:block">
        <div className="absolute top-[46px] left-11 flex h-[58px] w-[1152px] items-center justify-center gap-16">
          <p className="text-[17px] leading-[22px] font-medium tracking-[-0.011em] text-muted">Naplánujte obsah pro</p>
          {NETWORKS.map((n) => (
            <span key={n.id} className="flex items-center gap-3">
              <NetworkBadge network={n.id} size={29} />
              <span className="text-[20px] leading-[25px] font-bold tracking-[-0.028em] text-web-body">{n.label}</span>
            </span>
          ))}
        </div>
        <div className="absolute top-[145px] left-[2px] h-px w-[1236px] bg-line" />
      </div>

      <div className="mx-auto max-w-[480px] px-6 xl:hidden">
        <ul className="-mx-[10px] grid grid-cols-4 pt-[22px] pb-[21px]">
          {NETWORKS.map((n) => (
            <li key={n.id} className="flex flex-col items-center gap-[10px]">
              <NetworkBadge network={n.id} size={26} />
              <span className="text-[13px] leading-[17px] font-semibold tracking-[-0.011em] text-web-body">{n.label}</span>
            </li>
          ))}
        </ul>
        <div className="h-px bg-line" />
      </div>
    </section>
  );
}

const STEPS = ["Kalendář", "Obsah", "Termíny", "Schválení", "Výsledky"];

type Feature = {
  image: string;
  eyebrow: string;
  title: [string, string];
  body: string;
  bodyWidth: number;
  link: { href: string; label: string };
  mobileImage: string;
  mobileTitle: string;
  mobileBody: string;
  mobileLink: { href: string; label: string };
};

const FEATURES: Feature[] = [
  {
    image: "obsah",
    eyebrow: "01     /     Tvorba",
    title: ["Každá síť má svůj", "vlastní formát."],
    body: "Z jednoho námětu připravíte Reel na Instagram i fotku s příběhem na LinkedIn. Náhled máte při psaní hned vedle textu.",
    bodyWidth: 495,
    link: { href: "/ukazka/obsah", label: "Otevřít editor" },
    mobileImage: "m-obsah",
    mobileTitle: "Každá síť má svůj formát.",
    mobileBody: "Z jednoho námětu připravíte Reel na Instagram i fotku s příběhem na LinkedIn.",
    mobileLink: { href: "/ukazka/obsah", label: "Otevřít editor" },
  },
  {
    image: "casy",
    eyebrow: "02     /     Doporučený čas",
    title: ["Ráno na LinkedIn.", "Večer na Instagram."],
    body: "Podívejte se, jak se dařilo podobným příspěvkům na vašem profilu. U každé sítě uvidíte důvod doporučení a čas můžete sami změnit.",
    bodyWidth: 549,
    link: { href: "/ukazka/terminy", label: "Porovnat časy" },
    mobileImage: "m-casy",
    mobileTitle: "Kdy se vyplatí publikovat?",
    mobileBody:
      "Na každé síti uvidíte návrh času i důvody podle výsledků podobných příspěvků. Termín můžete sami změnit.",
    mobileLink: { href: "/ukazka/terminy", label: "Porovnat časy" },
  },
  {
    image: "schvaleni",
    eyebrow: "03     /     Schvalování",
    title: ["Jedna úprava nemusí", "zdržet celou kampaň."],
    body: "Schvalovatel může vrátit Reel s komentářem a fotku rovnou schválit. Každá varianta má svou historii, termín a odpovědnou osobu.",
    bodyWidth: 529,
    link: { href: "/ukazka/schvaleni", label: "Vyzkoušet schvalování" },
    mobileImage: "m-schvaleni",
    mobileTitle: "Schválení po sítích",
    mobileBody: "Fotka může vyjít podle plánu, i když Reel čeká na úpravu. Komentáře zůstanou přímo u obsahu.",
    mobileLink: { href: "/ukazka/schvaleni", label: "Projít schvalování" },
  },
];

/** Rows in Figma: image at y, text column 48 px lower; images alternate left and right. */
const ROW_TOP = [422, 956, 1490];

export function HowItWorks() {
  return (
    <section id="jak-funguje" aria-labelledby="jak-title" className="scroll-mt-4 bg-web-section">
      {/* desktop */}
      <div className="relative mx-auto hidden h-[2070px] w-[1240px] xl:block">
        <Eyebrow className="absolute top-[94px] left-1">Jak funguje Social Bridge</Eyebrow>
        <h2 id="jak-title" className="absolute top-[126px] left-0 flex items-baseline gap-[18px] whitespace-nowrap">
          <span className="text-[68px] leading-[80px] font-bold tracking-[-0.051em] text-ink">Jedna výprava.</span>
          <Serif className="text-[78px] leading-[91px]">Dva příspěvky.</Serif>
        </h2>
        <WebButton
          href="/ukazka"
          variant="outline"
          arrow
          className="absolute top-[154px] left-[1033px] h-[54px] w-[203px] rounded-2xl bg-web-raised text-[16px] leading-5"
        >
          Projít ukázku
        </WebButton>

        <ol aria-label="Cesta příspěvku" className="absolute top-[268px] left-0 h-[86px] w-[1240px] rounded-[22px] bg-web-steps">
          {STEPS.map((label, i) => (
            <li key={label} className="absolute top-[24.5px] flex items-center" style={{ left: 34 + i * 244 }}>
              <span className="flex size-[37px] items-center justify-center rounded-full bg-web-raised text-[13.7px] leading-[18px] font-bold text-primary">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="ml-[14px] text-[19px] leading-6 font-bold tracking-[-0.028em] text-ink">{label}</span>
              {i < STEPS.length - 1 && (
                <Arrow className="absolute top-[10px] left-[186px] size-[18px] text-web-step-arrow" />
              )}
            </li>
          ))}
        </ol>

        {FEATURES.map((f, i) => {
          const imageLeft = i % 2 === 0;
          const top = ROW_TOP[i];
          const textLeft = imageLeft ? 731 : 4;
          return (
            <div key={f.image}>
              <div
                className="absolute h-[460px] w-[628px] overflow-hidden rounded-[32px]"
                style={{ top, left: imageLeft ? 0 : 612 }}
              >
                <ThemedImage name={f.image} alt="" width={628} height={460} className="size-full" />
              </div>
              <div className="absolute" style={{ top: top + 48, left: textLeft }}>
                <Eyebrow>{f.eyebrow}</Eyebrow>
                <h3 className="mt-[26px] text-[46px] leading-[52px] font-bold tracking-[-0.045em] whitespace-nowrap text-ink">
                  {f.title[0]}
                  <br />
                  {f.title[1]}
                </h3>
                <p
                  className="mt-[27px] text-[19px] leading-[29px] font-medium tracking-[-0.016em] text-web-body"
                  style={{ width: f.bodyWidth }}
                >
                  {f.body}
                </p>
                <TextLink href={f.link.href} className="absolute top-[324px] left-0">
                  {f.link.label}
                </TextLink>
              </div>
            </div>
          );
        })}
      </div>

      {/* mobile */}
      <div className="mx-auto max-w-[480px] px-6 pt-[50px] pb-[54px] xl:hidden">
        <Eyebrow>Jak funguje Social Bridge</Eyebrow>
        <h2 className="mt-[23px] -ml-px">
          <span className="block text-[40px] leading-[50px] font-bold tracking-[-0.05em] text-ink">Jedna výprava.</span>
          <Serif className="-mt-[10px] text-[50px] leading-[62px]">Dva příspěvky.</Serif>
        </h2>
        {FEATURES.map((f, i) => (
          <div key={f.mobileImage} className={i === 0 ? "mt-[35px]" : "mt-[53px]"}>
            <div className="-ml-px w-full max-w-[344px] overflow-hidden rounded-[22px]">
              <ThemedImage name={f.mobileImage} alt="" width={344} height={292} className="h-auto w-full" />
            </div>
            <h3 className="mt-7 text-[24px] leading-[31px] font-bold tracking-[-0.028em] text-ink">{f.mobileTitle}</h3>
            <p className="mt-[18px] min-h-[72px] text-[16px] leading-6 font-medium tracking-[-0.016em] text-web-body">
              {f.mobileBody}
            </p>
            <TextLink href={f.mobileLink.href} size="sm" className="mt-9">
              {f.mobileLink.label}
            </TextLink>
          </div>
        ))}
      </div>
    </section>
  );
}
