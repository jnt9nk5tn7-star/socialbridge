import type { ReactNode } from "react";
import { ActionButton } from "@/components/approval/parts";
import { BookmarkIcon, ChartIcon, ClockIcon, SendIcon } from "@/components/icons";
import { Card, ResultsHeader } from "./parts";
import { RESULTS } from "./routes";

const DEFINITIONS: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: "Součet dosahů",
    text: "Sčítáme organické dosahy jednotlivých příspěvků. Stejný účet může vidět více příspěvků a v součtu se objevit víckrát.",
    icon: <ChartIcon size={21} />,
  },
  {
    title: "Míra uložení",
    text: "Počet uložení vydělíme dosahem a vynásobíme stem. U více příspěvků dělíme součet uložení součtem jejich dosahů.",
    icon: <BookmarkIcon size={21} />,
  },
  {
    title: "Srovnatelné příspěvky",
    text: "U každého sledujeme prvních 72 hodin od vydání. Srovnávací medián tvoří šest jiných organických Reels stejného účtu za 28 dní.",
    icon: <ClockIcon size={21} />,
  },
  {
    title: "Úplnost a sdílení",
    text: "Chybějící údaje mají pomlčku a nevstupují do součtů. Sdílení vyjadřuje počet sdílení obsahu, ne počet různých uživatelů.",
    icon: <SendIcon size={21} />,
  },
];

const PERIODS = [
  { label: "28 dní", range: "14. 11. – 11. 12. oproti 17. 10. – 13. 11." },
  { label: "7 dní", range: "5.–11. 12. oproti 28. 11. – 4. 12." },
];

/** The same periods in a real workspace, where the dates move with today. */
const LIVE_PERIODS = [
  { label: "28 dní", range: "Posledních 28 dní oproti předchozím 28 dnům" },
  { label: "7 dní", range: "Posledních 7 dní oproti předchozím 7 dnům" },
];

/** "24 / Jak číst výsledky" (Figma 4:25). `brand` is the real workspace; without it, the prototype's sample. */
export function MethodView({ brand }: { brand?: string } = {}) {
  const periods = brand ? LIVE_PERIODS : PERIODS;
  return (
    <>
      <ResultsHeader
        fallback={RESULTS}
        title="Jak číst výsledky"
        subtitle={brand ? `${brand}    /    Výpočet metrik` : "Instagram    /    Sever Outdoor    /    Modelová data"}
        actions={
          <ActionButton href={RESULTS} tone="primary" bold raised icon={<ChartIcon />} className="mt-px h-11 w-[202px]">
            Zpět k výsledkům
          </ActionButton>
        }
      />

      <div className="relative mt-[30px] h-[715px]">
        {/* "Definice metrik" */}
        <Card as="section" shadow aria-label="Definice metrik" className="absolute top-0 right-[518px] left-0 h-[715px]">
          {DEFINITIONS.map((item, i) => {
            const top = 29 + i * 168;
            return (
              <div key={item.title}>
                {i > 0 && <span className="absolute right-[27px] left-[25px] h-px bg-line" style={{ top: top - 29 }} />}
                <span
                  className="absolute left-[26px] flex size-11 items-center justify-center rounded-[12px] bg-hint text-primary"
                  style={{ top }}
                >
                  {item.icon}
                </span>
                <h2
                  className="absolute left-[92px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
                  style={{ top }}
                >
                  {item.title}
                </h2>
                <p
                  className="absolute right-[27px] left-[92px] text-[16px] leading-[25px] font-medium tracking-[-0.014em] text-text"
                  style={{ top: top + 43 }}
                >
                  {item.text}
                </p>
              </div>
            );
          })}
        </Card>

        {/* "Výpočet na příkladu" */}
        <Card as="section" radius={18} aria-label="Výpočet na příkladu" className="absolute top-0 right-0 h-[391px] w-[498px]">
          <h2 className="absolute top-[25px] left-[25px] text-[23px] leading-[32px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
            Ráno na hřebeni
          </h2>
          <p className="absolute top-[86px] left-[25px] text-[18px] leading-[25px] font-semibold tracking-[-0.014em] whitespace-pre text-text">
            {"1 624 uložení  /  32 480 dosah  ×  100"}
          </p>
          <p className="absolute top-[129px] left-[25px] text-[54px] leading-[73px] font-extrabold tracking-[-0.038em] whitespace-nowrap text-primary">
            5,0 %
          </p>
          <p className="absolute top-[242px] left-[25px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap text-text">
            Referenční míry uložení
          </p>
          <p className="absolute top-[276px] left-[25px] text-[19px] leading-[26px] font-bold tracking-[-0.014em] whitespace-pre text-ink">
            {"2,1  ·  2,8  ·  3,0  ·  3,4  ·  3,7  ·  4,0 %"}
          </p>
          <p className="absolute top-[328px] left-[25px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-nowrap text-text">
            Medián je průměr 3,0 a 3,4 %, tedy 3,2 %.
          </p>
        </Card>

        {/* "Období a zdroj" */}
        <Card as="section" shadow aria-label="Zdroj a období" className="absolute top-[409px] right-0 h-[306px] w-[498px]">
          <h2 className="absolute top-[22px] left-[23px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
            Zdroj a období
          </h2>
          <p className="absolute top-[63px] left-[23px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-pre text-muted">
            {brand ? "Snímek po 72 hodinách od vydání" : "Ukázková data    /    15. 12. 2026 ve 12:00"}
          </p>
          {periods.map((period, i) => (
            <div key={period.label}>
              <h3
                className="absolute left-[23px] text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink"
                style={{ top: 111 + i * 82 }}
              >
                {period.label}
              </h3>
              <p
                className="absolute left-[23px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-nowrap text-text"
                style={{ top: 141 + i * 82 }}
              >
                {period.range}
              </p>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
