import Link from "next/link";
import { Arches, Arrow, Eyebrow, Serif, TextLink, ThemedImage, WebButton } from "../primitives";

/* ---------- 04 / Analytika ---------- */

function ApricotLink({ href, children, size = "lg" }: { href: string; children: string; size?: "lg" | "sm" }) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center font-bold tracking-[-0.011em] whitespace-nowrap text-web-apricot focus-visible:outline-2 focus-visible:outline-web-apricot ${
        size === "lg" ? "h-10 gap-[10px] text-[17px] leading-[22px]" : "h-[42px] gap-2 text-[15px] leading-[19px]"
      }`}
    >
      {children}
      <Arrow className={`transition-transform duration-200 group-hover:translate-x-1 ${size === "lg" ? "size-[19px]" : "size-4"}`} />
    </Link>
  );
}

export function Results() {
  return (
    <section aria-labelledby="vysledky-title" className="relative overflow-hidden bg-web-dark">
      <div className="relative hidden h-[620px] xl:block">
        <Arches
          designWidth={1440}
          frame={{ x: -378, y: 152, w: 1460, h: 882.79 }}
          symbol={{ x: -128.68, y: -316.45, size: 1717.65 }}
          opacity={0.14}
        />
        <div className="relative mx-auto h-full w-[1240px]">
          <Eyebrow className="absolute top-[118px] left-[3px] text-web-apricot">{"04     /     Analytika"}</Eyebrow>
          <h2 id="vysledky-title" className="absolute top-[173px] left-0 whitespace-nowrap">
            <span className="block text-[54px] leading-[68px] font-bold tracking-[-0.045em] text-web-dark-heading">
              Co se vyplatí
            </span>
            <Serif className="-mt-[15px] text-[75px] leading-[95px] text-web-apricot">zopakovat?</Serif>
          </h2>
          <p className="absolute top-[354px] left-[3px] w-[480px] text-[19px] leading-[29px] font-medium tracking-[-0.016em] text-web-dark-body">
            Po 72 hodinách porovnáte uložení a prokliky s podobnými příspěvky. Uvidíte, co stojí za to zkusit v příští
            kampani.
          </p>
          <div className="absolute top-[487px] left-[3px]">
            <ApricotLink href="/ukazka/vysledky">Zobrazit výsledky</ApricotLink>
          </div>
          <div className="absolute top-[77px] left-[590px] h-[465.43px] w-[615px] overflow-hidden rounded-[20px]">
            <ThemedImage name="vysledky" alt="" width={615} height={465} className="size-full" />
          </div>
        </div>
      </div>

      <div className="relative pb-[17px] xl:hidden">
        <Arches
          designWidth={390}
          frame={{ x: -133, y: 181, w: 625, h: 377.91 }}
          symbol={{ x: -55.09, y: -135.47, size: 735.29 }}
          opacity={0.14}
        />
        <div className="relative mx-auto max-w-[480px] px-6 pt-[45px]">
          <Eyebrow className="text-web-apricot">Analytika</Eyebrow>
          <h2 className="mt-[19px] -ml-px text-[32px] leading-10 font-bold tracking-[-0.045em] text-web-dark-heading">
            Co zopakovat příště?
          </h2>
          <p className="mt-5 text-[16px] leading-6 font-medium tracking-[-0.016em] text-web-dark-body">
            Po 72 hodinách porovnáte uložení a prokliky s podobnými příspěvky.
          </p>
          <div className="mt-8 w-full max-w-[342px] overflow-hidden rounded-[11px]">
            <ThemedImage name="m-vysledky" alt="" width={342} height={259} className="h-auto w-full" />
          </div>
          <div className="mt-[13px]">
            <ApricotLink href="/ukazka/vysledky" size="sm">
              Zobrazit výsledky
            </ApricotLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Pro koho ---------- */

const ROLES = [
  {
    title: "Marketingové týmy",
    body: "Při plánování vidíte volná místa i rozpracované příspěvky. Každý ví, co má připravit a do kdy.",
    link: { href: "/ukazka", label: "Prohlédnout kalendář" },
  },
  {
    title: "Agentury",
    body: "Přidělte kolegům a klientům přístup jen k vybraným profilům. Připomínky zůstanou u správné verze obsahu.",
    link: { href: "/ukazka/schvaleni", label: "Projít schvalování" },
  },
  {
    title: "Vedoucí marketingu",
    body: "Porovnejte výsledek kampaně s podobnými příspěvky. Při další poradě víte, kterému formátu dát prostor.",
    link: { href: "/ukazka/vysledky", label: "Podívat se na výsledky" },
  },
];

export function ForWhom() {
  return (
    <section id="pro-koho" aria-labelledby="pro-koho-title" className="scroll-mt-4 bg-web-bg">
      <div className="relative mx-auto hidden h-[712px] w-[1240px] xl:block">
        <Eyebrow className="absolute top-[101px] left-[2px]">Pro koho</Eyebrow>
        <h2 id="pro-koho-title" className="absolute top-[155px] -left-px whitespace-nowrap">
          <span className="block text-[53px] leading-[67px] font-bold tracking-[-0.045em] text-ink">Společný plán,</span>
          <Serif className="-mt-[19px] text-[75px] leading-[94px]">různé role.</Serif>
        </h2>
        <p className="absolute top-[339px] left-[3px] w-[386px] text-[19px] leading-[29px] font-medium tracking-[-0.016em] text-web-body">
          Každému v týmu můžete dát přístup jen k účtům a úkolům, které má na starosti.
        </p>
        <WebButton
          href="/registrace"
          variant="outline"
          arrow
          className="absolute top-[503px] left-[3px] h-14 w-[210px] rounded-2xl text-[17px] leading-[22px]"
        >
          Vytvořit účet
        </WebButton>
        <ol className="absolute top-[88px] left-[473px] w-[766px] border-b border-line">
          {ROLES.map((r, i) => (
            <li key={r.title} className="relative h-[186px] border-t border-line">
              <span className="absolute top-[24px] left-px text-[16px] leading-5 font-semibold tracking-[-0.011em] text-primary">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="absolute top-[17px] left-[68px] text-[28px] leading-[35px] font-bold tracking-[-0.028em] text-ink">
                {r.title}
              </h3>
              <p className="absolute top-[64px] left-[69px] w-[657px] text-[17px] leading-[26px] font-medium tracking-[-0.016em] text-web-body">
                {r.body}
              </p>
              <TextLink href={r.link.href} className="absolute top-[124px] left-[69px]">
                {r.link.label}
              </TextLink>
            </li>
          ))}
        </ol>
      </div>

      <div className="mx-auto max-w-[480px] px-6 pt-[57px] pb-9 xl:hidden">
        <Eyebrow>Pro koho</Eyebrow>
        <h2 className="mt-[22px] -ml-px">
          <span className="block text-[36px] leading-[45px] font-bold tracking-[-0.045em] text-ink">Společný plán,</span>
          <Serif className="-mt-[7px] text-[47px] leading-[59px]">různé role.</Serif>
        </h2>
        <ol className="mt-[29px]">
          {ROLES.map((r) => (
            <li key={r.title} className="border-t border-line pt-[21px] pb-4 last:pb-0">
              <h3 className="text-[23px] leading-[29px] font-bold tracking-[-0.028em] text-ink">{r.title}</h3>
              <p className="mt-[17px] min-h-[66px] text-[15px] leading-[22px] font-medium tracking-[-0.016em] text-web-body">
                {r.body}
              </p>
              <TextLink href={r.link.href} size="sm" className="mt-[18px]">
                {r.link.label}
              </TextLink>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Roční předplatné ---------- */

const INCLUDED = [
  "Plánování obsahu a správa profilů",
  "Schvalování v týmu a historie verzí",
  "Doporučené časy a analytika",
];

function Check({ size }: { size: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-web-mint text-[9.6px] leading-[13px] font-bold text-web-green"
      style={{ width: size, height: size }}
    >
      ✓
    </span>
  );
}

export function Pricing() {
  return (
    <section id="predplatne" aria-labelledby="predplatne-title" className="scroll-mt-4 bg-web-section">
      <div className="mx-auto hidden h-[647px] w-[1288px] pt-[26px] xl:block">
        <div className="relative h-[556px] overflow-hidden rounded-[38px] bg-linear-to-r from-[var(--web-offer-from)] to-[var(--web-offer-to)]">
          <Arches
            frame={{ x: -409, y: 276, w: 1383, h: 836.23 }}
            symbol={{ x: -121.9, y: -299.75, size: 1627.06 }}
            opacity={0.11}
          />
          <Eyebrow className="absolute top-[75px] left-[68px]">Roční předplatné</Eyebrow>
          <h2 id="predplatne-title" className="absolute top-[127px] left-[66px] whitespace-nowrap">
            <span className="block text-[61px] leading-[77px] font-bold tracking-[-0.045em] text-ink">Nabídka pro</span>
            <Serif className="-mt-[17px] text-[78px] leading-[98px]">váš tým.</Serif>
          </h2>
          <p className="absolute top-[308px] left-[70px] w-[470px] text-[19px] leading-[29px] font-medium tracking-[-0.016em] text-web-body">
            Kolik lidí bude připravovat příspěvky a kolik profilů spravujete? Podle toho vám připravíme nabídku na rok.
          </p>
          <div className="absolute top-12 left-[637px] h-[460px] w-[597px] rounded-[28px] bg-web-raised shadow-web-soft">
            <p className="absolute top-[35px] left-[34px] text-[34px] leading-[43px] font-bold tracking-[-0.045em] text-ink">
              Cena na vyžádání
            </p>
            <p className="absolute top-[89px] left-[35px] text-[17px] leading-[22px] font-medium tracking-[-0.011em] text-muted">
              Individuální nabídka na 12 měsíců
            </p>
            <div className="absolute top-[140px] left-[35px] h-px w-[527px] bg-line" />
            <ul className="absolute top-[164px] left-9 flex flex-col gap-5">
              {INCLUDED.map((item) => (
                <li key={item} className="flex items-start gap-[15px]">
                  <Check size={26} />
                  <span className="text-[18px] leading-[23px] font-semibold tracking-[-0.011em] text-ink">{item}</span>
                </li>
              ))}
            </ul>
            <WebButton
              href="/poptavka"
              arrow
              className="absolute top-[322px] left-[35px] h-[61px] w-[527px] rounded-[18px] text-[18px] leading-[23px]"
            >
              Vyžádat cenovou nabídku
            </WebButton>
            <p className="absolute top-[403px] left-0 w-full text-center text-[15px] leading-[19px] font-medium tracking-[-0.011em] text-muted">
              Nezávazně a bez registrace
            </p>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden bg-linear-to-b from-[var(--web-offer-from)] to-[var(--web-offer-to)] pb-[42px] xl:hidden">
        <Arches
          designWidth={390}
          frame={{ x: -127, y: 202, w: 743, h: 449.26 }}
          symbol={{ x: -65.49, y: -161.05, size: 874.12 }}
          opacity={0.12}
        />
        <div className="relative mx-auto max-w-[480px] px-6 pt-12">
          <Eyebrow>Roční předplatné</Eyebrow>
          <h2 className="mt-5 -ml-[2px] text-[37px] leading-[47px] font-bold tracking-[-0.045em] text-ink">Cena na vyžádání</h2>
          <p className="mt-5 text-[16px] leading-6 font-medium tracking-[-0.016em] text-web-body">
            Nabídku na 12 měsíců připravíme podle počtu profilů a velikosti vašeho týmu.
          </p>
          <div className="mt-[37px] -mx-[3px] rounded-[22px] bg-web-raised px-[15px] pt-5 pb-6 shadow-web-soft">
            <ul className="flex flex-col gap-[15px] px-[2px]">
              {INCLUDED.map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <Check size={23} />
                  <span className="text-[15px] leading-[19px] font-semibold tracking-[-0.011em] text-ink">{item}</span>
                </li>
              ))}
            </ul>
            <WebButton href="/poptavka" arrow className="mt-[27px] h-[52px] w-full rounded-[15px] text-[16px] leading-5">
              Vyžádat cenovou nabídku
            </WebButton>
            <p className="mt-[17px] text-center text-[14px] leading-[18px] font-medium tracking-[-0.011em] text-muted">
              Nezávazně a bez registrace
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Časté otázky ---------- */

const FAQ = [
  {
    q: "Které sítě můžeme připojit?",
    a: "Instagram, Facebook, LinkedIn a TikTok. V nastavení vyberete profil a určíte, kdo na něm smí pracovat.",
  },
  {
    q: "Co když má klient připomínku jen k jedné síti?",
    a: "Každou variantu může schválit samostatně. Ostatní schválené příspěvky si ponechají své termíny.",
  },
  {
    q: "Jak vzniká doporučení času?",
    a: "Porovnáváme historii stejného profilu, formát a den v týdnu. U návrhu uvidíte počet srovnatelných příspěvků i výsledky podle hodin. Čas lze změnit.",
  },
  {
    q: "Musím se pro cenovou nabídku registrovat?",
    a: "Ne. Stačí uvést velikost týmu, počet spravovaných profilů a pracovní kontakt. Poptávka je nezávazná.",
  },
  {
    q: "Objednám registrací roční předplatné?",
    a: "Registrací si vytvoříte účet. Roční předplatné řešíte samostatně na základě individuální nabídky.",
  },
];

/** Desktop rows are fixed in Figma: the third answer reserves room for a third line. */
const FAQ_ROW = [146, 146, 176, 146, 146];

export function Faq() {
  return (
    <section id="otazky" aria-labelledby="otazky-title" className="scroll-mt-4 bg-web-section">
      <div className="relative mx-auto hidden h-[864px] w-[1240px] xl:block">
        <Eyebrow className="absolute top-[66px] left-[2px]">Časté otázky</Eyebrow>
        <h2 id="otazky-title" className="absolute top-[119px] -left-px whitespace-nowrap">
          <span className="block text-[55px] leading-[69px] font-bold tracking-[-0.045em] text-ink">Než se</span>
          <Serif className="-mt-[22px] text-[75px] leading-[94px]">rozhodnete.</Serif>
        </h2>
        <TextLink href="/ukazka" className="absolute top-[308px] left-[3px]">
          Prohlédnout ukázku
        </TextLink>
        <dl className="absolute top-[59px] left-[458px] w-[780px] border-b border-line">
          {FAQ.map((item, i) => (
            <div key={item.q} className="border-t border-line pt-[21px]" style={{ height: FAQ_ROW[i] }}>
              <dt className="w-[770px] text-[23px] leading-[31px] font-bold tracking-[-0.028em] text-ink">{item.q}</dt>
              <dd className="mt-[13px] w-[750px] text-[17px] leading-[26px] font-medium tracking-[-0.016em] text-web-body">
                {item.a}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mx-auto max-w-[480px] px-6 pt-[60px] pb-[30px] xl:hidden">
        <h2 className="-ml-px text-[37px] leading-[47px] font-bold tracking-[-0.045em] text-ink">Časté otázky</h2>
        <dl className="mt-[47px]">
          {FAQ.map((item) => (
            <div key={item.q} className="border-t border-line pt-[22px] pb-[30px]">
              <dt className="text-[21px] leading-[27px] font-bold tracking-[-0.028em] text-ink">{item.q}</dt>
              <dd className="mt-[13px] text-[16px] leading-6 font-medium tracking-[-0.016em] text-web-body">{item.a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ---------- Závěrečná výzva ---------- */

export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="relative overflow-hidden">
      <div className="relative hidden h-[431px] bg-linear-to-b from-[var(--web-cta-from)] to-[var(--web-cta-to)] xl:block">
        <Arches
          designWidth={1440}
          frame={{ x: -295, y: 162, w: 2001, h: 1209.91 }}
          symbol={{ x: -176.37, y: -433.7, size: 2354.12 }}
          opacity={0.09}
        />
        <div className="relative flex flex-col items-center pt-[72px]">
          <h2 id="cta-title" className="text-[72px] leading-[88px] font-bold tracking-[-0.05em] whitespace-nowrap text-ink">
            Co vydáte příště?
          </h2>
          <p className="mt-6 text-[21px] leading-[27px] font-medium tracking-[-0.017em] text-web-body">
            Projděte si celý postup nebo si nechte připravit nabídku.
          </p>
          <div className="mt-14 flex gap-[17px]">
            <WebButton href="/poptavka" arrow className="h-[60px] w-[246px] rounded-[17px] text-[18px] leading-[23px]">
              Získat nabídku
            </WebButton>
            <WebButton href="/registrace" variant="outline" className="h-[60px] w-[235px] rounded-[17px] text-[18px] leading-[23px]">
              Registrovat se
            </WebButton>
          </div>
        </div>
      </div>

      <div className="relative bg-linear-to-b from-[var(--web-bg)] to-[var(--web-mcta-to)] pb-[58px] xl:hidden">
        <Arches
          designWidth={390}
          frame={{ x: -96, y: 171, w: 640, h: 386.98 }}
          symbol={{ x: -56.41, y: -138.72, size: 752.94 }}
          opacity={0.14}
        />
        <div className="relative mx-auto flex max-w-[480px] flex-col items-center px-6 pt-12">
          <h2 className="text-[36px] leading-[45px] font-bold tracking-[-0.045em] text-ink">Co vydáte příště?</h2>
          <WebButton href="/poptavka" arrow className="mt-[39px] h-[54px] w-full rounded-2xl text-[16px] leading-5">
            Získat nabídku
          </WebButton>
          <WebButton href="/registrace" variant="outline" className="mt-[11px] h-[54px] w-full rounded-2xl text-[16px] leading-5">
            Registrovat se
          </WebButton>
          <Link
            href="/prihlaseni"
            className="mt-6 flex h-[42px] w-[180px] items-center justify-center rounded-md text-[16px] leading-5 font-semibold tracking-[-0.011em] text-ink"
          >
            Přihlásit se
          </Link>
        </div>
      </div>
    </section>
  );
}
