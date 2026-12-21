import { Card } from "@/components/settings/parts";

const STEPS = [
  { title: "Zvol konkrétní profil.", text: "Zobrazí se účty, ke kterým máš přístup." },
  { title: "Urči, co smí Social Bridge dělat.", text: "Můžeš začít pouze se čtením výsledků." },
  { title: "Potvrď výběr.", text: "Připojení samo nic nepublikuje." },
];

/** "Cílový prostor" of S02: the brand the profile joins and what happens next. */
export function ConnectAside({ brand, note = "Ukázkový režim bez přihlášení k síti." }: { brand: string; note?: string }) {
  return (
    <Card className="h-[615px] w-[480px] shrink-0 px-6 pt-[26px]">
      <h2 className="text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Kam účet přidáváš</h2>
      <div className="mt-[31px] flex h-[73px] items-center gap-[14px] rounded-[14px] bg-bg px-4">
        <span aria-hidden="true" className="flex size-[42px] items-center justify-center rounded-[14px] bg-brand-tile text-[21px] leading-[29px] font-extrabold tracking-[-0.023em] text-[#ffb975]">
          {brand.slice(0, 1).toUpperCase()}
        </span>
        <span className="truncate text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-ink">{brand}</span>
      </div>
      <h3 className="mt-[52px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">Před připojením</h3>
      <ol className="mt-7 flex flex-col gap-[35px]">
        {STEPS.map((step, i) => (
          <li key={step.title} className="relative pl-9">
            <span className="absolute top-0 left-0 text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-primary">{`0${i + 1}`}</span>
            <p className="text-[16px] leading-[22px] font-bold tracking-[-0.01em] text-ink">{step.title}</p>
            <p className="mt-[6px] text-[14px] leading-[20px] font-medium tracking-[-0.01em] text-muted">{step.text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-[44px] h-px bg-line" />
      <p className="mt-[29px] text-[14px] leading-[19px] font-semibold tracking-[-0.01em] text-muted">{note}</p>
    </Card>
  );
}
