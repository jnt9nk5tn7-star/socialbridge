import Link from "next/link";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { Arches, Serif, ThemedImage, WebButton } from "../primitives";

/** Instagram post card tilted next to the calendar ("Schválený příspěvek / Instagram"). */
function TiltedPostCard() {
  return (
    <div className="web-intro absolute top-[645px] left-[-43px] flex [--intro-o:0.02] [--intro-x:-88px] [--intro-y:113px] h-[286.43px] w-[252.43px] items-center justify-center">
      <Link
        href="/ukazka/obsah"
        aria-label="Příspěvek Noc pod hvězdami na Instagram"
        className="relative block h-[267.4px] w-[230px] -rotate-5 rounded-[18.7px] bg-web-section shadow-[0_1.87px_5.61px_#7338260f,0_13.09px_29.92px_#622b1530] transition-[transform,translate,box-shadow] duration-[240ms] ease-out hover:-translate-y-[9px] hover:shadow-[0_1.87px_5.61px_#7338260f,0_14px_16px_#1f100a24] motion-reduce:hover:translate-y-0"
      >
        <span className="absolute top-[9.35px] left-[9.35px] block h-[181.38px] w-[211.3px] overflow-hidden rounded-[12.15px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- static demo photo */}
          <img src="/demo/ledovec.png" alt="" className="size-full object-cover" />
          <span className="absolute inset-0 bg-linear-to-b from-[#331b1200] via-[#331b1200] to-[#251821ad]" />
          <span className="absolute top-[12.15px] left-[12.15px] flex size-[32.72px] items-center justify-center rounded-[9.35px] bg-white">
            <NetworkBadge network="instagram" size={20.57} />
          </span>
          <span className="absolute top-[143.05px] left-[13.09px] text-[17.76px] leading-[22.44px] font-bold tracking-[-0.011em] whitespace-nowrap text-white">
            Noc pod hvězdami
          </span>
        </span>
        <span className="absolute top-[203.82px] left-[14.96px] text-[13.09px] leading-[16.83px] font-semibold tracking-[-0.011em] whitespace-pre text-web-body">
          {"Pá 18. 12.   ·   19:00"}
        </span>
        <span className="absolute top-[200.08px] left-[141.18px] flex h-[24.31px] items-center gap-[6.55px] rounded-[12.15px] bg-hint px-[11.22px]">
          <span className="size-[5.61px] rounded-full bg-primary" />
          <span className="text-[11.22px] leading-[14px] font-bold tracking-[-0.011em] text-primary">V plánu</span>
        </span>
        <span className="absolute top-[240.28px] left-[14.96px] flex gap-[5.6px]">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={`h-[4.68px] w-[35.53px] rounded-[1.87px] ${i < 4 ? "bg-primary" : "bg-line"}`} />
          ))}
        </span>
      </Link>
    </div>
  );
}

function ApprovedCard() {
  return (
    <Link
      href="/ukazka/schvaleni"
      aria-label="Schváleno: Jakub Čech, právě teď"
      className="web-intro absolute top-[613px] left-[1031px] block [--intro-o:0.01] [--intro-x:58px] [--intro-y:20px] h-[87px] w-[258px] rounded-[18.2px] bg-web-section shadow-web-float transition-[transform,translate,box-shadow] duration-[240ms] ease-out hover:shadow-web-lift-card hover:-translate-y-[9px] motion-reduce:hover:translate-y-0"
    >
      <span className="absolute top-[20.24px] left-[17.2px] flex size-[46.54px] items-center justify-center rounded-full bg-web-mint text-[17.22px] leading-[22px] font-bold text-web-green">
        ✓
      </span>
      <span className="absolute top-[16.19px] left-[79.93px] text-[19.22px] leading-[24.28px] font-bold tracking-[-0.011em] text-ink">
        Schváleno
      </span>
      <span className="absolute top-[46.54px] left-[79.93px] text-[13.15px] leading-[17.2px] font-medium tracking-[-0.011em] whitespace-pre text-web-body">
        {"Jakub Čech   ·   právě teď"}
      </span>
    </Link>
  );
}

const DESKTOP_BG =
  "bg-[linear-gradient(180deg,var(--web-hero-0)_0%,var(--web-hero-29)_29%,var(--web-hero-55)_55%,var(--web-hero-72)_72%,var(--web-hero-100)_100%)]";
const MOBILE_BG = "bg-[linear-gradient(180deg,var(--web-bg)_0%,var(--web-mhero-38)_38%,var(--web-mhero-100)_100%)]";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-x-clip">
      {/* desktop: 01 / Úvodní stránka */}
      <div className={`relative hidden h-[1290px] overflow-hidden xl:block ${DESKTOP_BG}`}>
        <Arches
          designWidth={1440}
          frame={{ x: -302, y: 377, w: 2020, h: 1221 }}
          symbol={{ x: -178.04, y: -437.82, size: 2376.47 }}
          opacity={0.21}
          className="web-intro [--intro-o:0.1] [--intro-y:126px]"
        />
        <div className="relative mx-auto h-full w-[1240px]">
          <h1 id="hero-title" className="absolute top-12 left-1/2 -translate-x-1/2 text-center whitespace-nowrap">
            <span className="web-intro block text-[88px] [--intro-o:0.86] [--intro-y:23px] leading-[104px] font-bold tracking-[-0.057em] text-ink">
              Od nápadu po výsledky.
            </span>
            <Serif className="web-intro -mt-[22px] text-[112px] [--intro-o:0.16] [--intro-y:43px] leading-[132px] tracking-[-0.025em]">V jednom kalendáři.</Serif>
          </h1>
          <p className="web-intro absolute top-[282px] [--intro-o:0.86] [--intro-y:23px] left-1/2 w-[842px] -translate-x-1/2 text-center text-[21px] leading-[31px] font-medium tracking-[-0.017em] text-web-body">
            Naplánujte obsah pro sociální sítě, schvalte ho s týmem
            <br />a zjistěte, kdy má největší smysl publikovat.
          </p>
          <div className="web-intro absolute top-[377px] left-1/2 flex [--intro-o:0.88] [--intro-y:12px] -translate-x-1/2 gap-4">
            <WebButton href="/ukazka" arrow className="h-[60px] w-[249px] rounded-[17px] text-[18px] leading-[23px]">
              Prohlédnout ukázku
            </WebButton>
            <WebButton href="/poptavka" variant="outline" className="h-[60px] w-[205px] rounded-[17px] text-[18px] leading-[23px]">
              Získat nabídku
            </WebButton>
          </div>
          <Link
            href="/plan"
            className="web-intro absolute top-[452px] left-1/2 flex [--intro-o:0.88] [--intro-y:12px] h-[39px] w-[202px] -translate-x-1/2 items-center justify-center rounded-[18px] text-[15px] font-bold text-web-link-strong hover:underline focus-visible:outline-2 focus-visible:outline-primary"
          >
            Spustit prototyp
          </Link>
          <Link
            href="/ukazka"
            aria-label="Ukázka kalendáře"
            className="web-intro absolute top-[505px] left-20 block [--intro-o:0.2] [--intro-y:178px] h-[728px] w-[1080px] overflow-hidden rounded-[27px] shadow-web-card"
          >
            <ThemedImage name="hero-kalendar" alt="" width={1080} height={728} priority className="size-full" />
          </Link>
          <TiltedPostCard />
          <ApprovedCard />
        </div>
      </div>

      {/* mobile: M01 */}
      <div className={`relative overflow-hidden pb-[42px] xl:hidden ${MOBILE_BG}`}>
        <Arches
          designWidth={390}
          frame={{ x: -144, y: 397, w: 701, h: 423.86 }}
          symbol={{ x: -61.79, y: -151.93, size: 824.71 }}
          opacity={0.17}
          className="web-intro [--intro-o:0.08] [--intro-y:126px]"
        />
        <div className="relative mx-auto flex max-w-[480px] flex-col items-center px-6 pt-7 text-center">
          <h1 className="whitespace-nowrap">
            <span className="web-intro block text-[47px] [--intro-o:0.86] [--intro-y:23px] leading-[54px] font-bold tracking-[-0.05em] text-ink">
              Od nápadu
              <br />
              po výsledky.
            </span>
            <Serif className="web-intro text-[51px] [--intro-o:0.16] [--intro-y:43px] leading-[64px] tracking-[-0.025em]">V jednom kalendáři.</Serif>
          </h1>
          <p className="web-intro mt-6 w-[325px] [--intro-o:0.86] [--intro-y:23px] text-[17px] leading-[25px] font-medium tracking-[-0.017em] text-web-body">
            Naplánujte obsah, schvalte ho s týmem a zjistěte, kdy publikovat na každé síti.
          </p>
          <WebButton href="/ukazka" arrow className="web-intro mt-11 h-[54px] w-full [--intro-o:0.88] [--intro-y:12px] rounded-2xl text-[16px] leading-5">
            Prohlédnout ukázku
          </WebButton>
          <WebButton href="/poptavka" variant="outline" className="web-intro mt-[11px] h-[51px] w-full [--intro-o:0.88] [--intro-y:12px] rounded-[15px] text-[16px] leading-5">
            Získat nabídku
          </WebButton>
          <Link
            href="/plan"
            className="web-intro mt-[2px] flex h-9 w-[164px] [--intro-o:0.88] [--intro-y:12px] items-center justify-center rounded-[18px] text-[13px] font-bold text-web-link-strong"
          >
            Spustit prototyp
          </Link>
          <Link
            href="/ukazka"
            aria-label="Ukázka týdne v kalendáři"
            className="web-intro mt-1 block w-full max-w-[342px] [--intro-o:0.2] [--intro-y:110px] overflow-hidden rounded-[19px] shadow-[0_2px_6px_#7338260d,0_10px_26px_#622b1526]"
          >
            <ThemedImage name="m-tyden" alt="" width={342} height={274} priority className="h-auto w-full" />
          </Link>
        </div>
      </div>
    </section>
  );
}
