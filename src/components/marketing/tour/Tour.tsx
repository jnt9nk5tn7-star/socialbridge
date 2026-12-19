import clsx from "clsx";
import Link from "next/link";
import { Arrow, Eyebrow, ThemedImage, WebButton } from "../primitives";
import { SiteNav } from "../SiteNav";
import { TOUR_STEPS, tourHref } from "./tourSteps";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function StepTabs({ active }: { active: number }) {
  return (
    <nav aria-label="Kroky ukázky" className="h-[62px] w-[1292px] rounded-[18px] bg-web-tabs p-[6px]">
      <ol className="flex">
        {TOUR_STEPS.map((step, i) => {
          const current = i === active;
          return (
            <li key={step.slug}>
              <Link
                href={tourHref(i)}
                aria-current={current ? "step" : undefined}
                className={clsx(
                  "flex h-[50px] w-[256px] items-center justify-center gap-[10px] rounded-[13px] transition-colors duration-200",
                  current ? "bg-web-raised shadow-[0_2px_6px_#7338260f,0_6px_16px_#622b150f]" : "hover:bg-web-raised/60",
                  focus,
                )}
              >
                <span
                  className={clsx(
                    "flex size-[26px] items-center justify-center rounded-full text-[13px] leading-4 font-bold",
                    current ? "bg-primary text-on-primary" : "bg-web-step-number text-web-body",
                  )}
                >
                  {i + 1}
                </span>
                <span
                  className={clsx(
                    "text-[17px] leading-[22px] font-bold tracking-[-0.011em]",
                    current ? "text-primary" : "text-web-body",
                  )}
                >
                  {step.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** One page of the product tour; `index` is 0–4. */
export function Tour({ index }: { index: number }) {
  const step = TOUR_STEPS[index];
  const number = String(index + 1).padStart(2, "0");
  const back =
    index === 0 ? { href: "/", label: "Zpět na web", short: "Zpět na web" } : { href: tourHref(index - 1), label: "Předchozí krok", short: "Zpět" };

  return (
    <>
      <SiteNav variant="tour" />
      <main className="flex-1 bg-web-bg">
        {/* desktop: 02–06 */}
        <div className="relative mx-auto hidden h-[872px] w-[1292px] xl:block">
          <div className="absolute top-0 left-[2px] h-px w-[1288px] bg-line" />
          <div className="absolute top-[31px] left-0">
            <StepTabs active={index} />
          </div>
          <div className="absolute top-[136px] left-[3px] w-[342px]">
            <Eyebrow className="mt-[26px]">{`Ukázka produktu     /     ${number}`}</Eyebrow>
            <h1 className="absolute top-[78px] left-0 text-[43px] leading-[49px] font-bold tracking-[-0.045em] whitespace-nowrap text-ink">
              {step.title[0]}
              <br />
              {step.title[1]}
            </h1>
            <p className="absolute top-[212px] left-0 w-[342px] text-[18px] leading-7 font-medium tracking-[-0.017em] text-web-body">
              {step.body}
            </p>
            <div className="absolute top-[386px] left-0 h-px w-[315px] bg-line" />
            <p className="absolute top-[414px] left-0 w-[315px] text-[16px] leading-6 font-medium tracking-[-0.016em] text-web-body">
              {step.note}
            </p>
            <WebButton
              href={step.cta.href}
              arrow
              className="absolute top-[536px] left-0 h-[54px] w-[302px] rounded-2xl text-[17px] leading-[22px]"
            >
              {step.cta.label}
            </WebButton>
            <Link
              href={back.href}
              className={clsx(
                "absolute top-[610px] left-0 inline-flex h-10 items-center gap-[10px] rounded-md text-[15px] leading-5 font-semibold tracking-[-0.011em] text-muted hover:text-ink",
                focus,
              )}
            >
              <Arrow direction="left" className="size-[15px]" />
              {back.label}
            </Link>
          </div>
          <div className="absolute top-[134px] left-[371px] h-[673px] w-[920px] overflow-hidden rounded-[26px]">
            <ThemedImage name={`ukazka/${step.slug}`} alt={`Ukázka: ${step.label}`} width={920} height={673} priority className="size-full" />
          </div>
          <p className="absolute top-[827px] left-[374px] text-[14px] leading-[18px] font-medium tracking-[-0.011em] whitespace-pre text-muted">
            {"Modelová data    /    Sever Outdoor"}
          </p>
          <Link
            href="/plan"
            className={clsx(
              "absolute top-[813px] left-[1088px] inline-flex h-10 items-center gap-[12px] rounded-md text-[15px] leading-5 font-semibold tracking-[-0.011em] text-primary hover:underline",
              focus,
            )}
          >
            Otevřít celý prototyp
            <Arrow direction="up-right" className="size-[14px]" />
          </Link>
        </div>

        {/* mobile: M03–M07 */}
        <div className="mx-auto max-w-[480px] px-6 pb-8 xl:hidden">
          <ol aria-label="Kroky ukázky" className="mt-[3px] -ml-[2px] flex gap-[6px]">
            {TOUR_STEPS.map((s, i) => (
              <li key={s.slug} className="flex-1">
                <Link
                  href={tourHref(i)}
                  aria-label={`${i + 1}. ${s.label}`}
                  aria-current={i === index ? "step" : undefined}
                  className={clsx("block py-2", focus)}
                >
                  <span className={clsx("block h-[5px] rounded-[2px]", i <= index ? "bg-primary" : "bg-web-progress")} />
                </Link>
              </li>
            ))}
          </ol>
          <Eyebrow className="mt-[37px]">{`${number}   /   ${step.label}`}</Eyebrow>
          <h1 className="mt-4 -ml-px text-[30px] leading-[34px] font-bold tracking-[-0.045em] text-ink">
            {step.title[0]} {step.title[1]}
          </h1>
          <div className="mt-[57px] -mx-[3px] overflow-hidden rounded-[22px]">
            <ThemedImage
              name={`ukazka/m-${step.slug}`}
              alt={`Ukázka: ${step.label}`}
              width={348}
              height={298}
              priority
              className="h-auto w-full"
            />
          </div>
          <p className="mt-[29px] min-h-[96px] text-[16px] leading-6 font-medium tracking-[-0.016em] text-web-body">{step.body}</p>
          <WebButton href={step.cta.href} arrow className="mt-[34px] -ml-px h-[53px] w-full rounded-[15px] text-[16px] leading-5">
            {step.cta.label}
          </WebButton>
          <div className="mt-[14px] flex items-center justify-between">
            <Link
              href={back.href}
              className={clsx("inline-flex h-10 items-center gap-[10px] rounded-md text-[14px] font-semibold tracking-[-0.011em] text-web-body", focus)}
            >
              <Arrow direction="left" className="size-[13px]" />
              {back.short}
            </Link>
            <Link
              href="/plan"
              className={clsx("inline-flex h-10 items-center gap-[10px] rounded-md text-[14px] font-semibold tracking-[-0.011em] text-primary", focus)}
            >
              Celý prototyp
              <Arrow direction="up-right" className="size-[13px]" />
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
