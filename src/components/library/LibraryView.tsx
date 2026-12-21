import clsx from "clsx";
import Link from "next/link";
import { ArrowUpRightIcon, BookmarkIcon, CalendarIcon, LayersIcon, PencilIcon, PlusIcon } from "@/components/icons";
import { PostMediaView } from "@/components/post/PostMediaView";
import { PrimaryButton } from "@/components/ui/Button";
import { StateBadge } from "@/components/ui/StateBadge";
import type { LibraryItem } from "@/lib/domain";
import type { LibraryAsset } from "@/lib/data/library";
import { UploadButton } from "./UploadButton";

type View = "all" | "drafts";

const HEADER: Record<View, { title: string; subtitle: (brand: string) => string }> = {
  all: {
    title: "Knihovna obsahu",
    subtitle: (brand) => `Podklady, koncepty a publikované příspěvky značky ${brand}.`,
  },
  drafts: {
    title: "Uložené koncepty",
    subtitle: () => "Na rozpracované příspěvky můžeš navázat přímo v editoru.",
  },
};

/** "06 / Knihovna" (Figma 4:7) and "25 / Uložené koncepty" (4:26). */
export function LibraryView({
  view,
  items,
  brand,
  assets,
  canUpload = false,
  canCreate = true,
}: {
  view: View;
  items: LibraryItem[];
  brand: string;
  /** Uploaded files ("Podklady"); the prototype's sample has none. */
  assets?: LibraryAsset[];
  canUpload?: boolean;
  /** Approvers and analysts do not create posts. */
  canCreate?: boolean;
}) {
  const shown = view === "drafts" ? items.filter((item) => item.state === "draft") : items;
  const header = HEADER[view];

  return (
    <>
      {/* Header: title at y 107, subtitle at 158, "Nový příspěvek" at 109 */}
      <div className="mt-[29px] flex items-start justify-between">
        <div>
          <h1 className="text-[34px] leading-[46px] font-bold tracking-[-0.038em] text-ink">{header.title}</h1>
          <p className="mt-[5px] ml-px text-[15px] leading-[21px] font-medium tracking-[-0.014em] text-muted">
            {header.subtitle(brand)}
          </p>
        </div>
        <div className="mt-[2px] flex gap-[14px]">
          {canUpload && <UploadButton />}
          {canCreate && (
            <PrimaryButton href="/prispevky/novy" icon={<PlusIcon size={18} />} className="w-[186px]">
              Nový příspěvek
            </PrimaryButton>
          )}
        </div>
      </div>

      <nav aria-label="Filtr obsahu" className="mt-[30px] flex h-[38px] gap-[6px]">
        <Tab href="/knihovna" active={view === "all"} width={96} icon={<LayersIcon size={18} />}>
          Vše
        </Tab>
        <Tab href="/knihovna/koncepty" active={view === "drafts"} width={138} icon={<PencilIcon size={18} strokeWidth={1.108} />}>
          Koncepty
        </Tab>
      </nav>

      <ul className="mt-[18px] grid grid-cols-2 gap-x-5 gap-y-[22px] lg:grid-cols-4">
        {shown.map((item) => (
          <li key={item.id}>
            <LibraryCard item={item} />
          </li>
        ))}
      </ul>

      {shown.length === 0 && (
        <div className="mt-[18px] flex h-[220px] flex-col items-center justify-center gap-2 rounded-[20px] border border-line bg-paper text-center">
          <p className="text-[19px] leading-[26px] font-bold tracking-[-0.014em] text-ink">
            {view === "drafts" ? "Žádné rozpracované koncepty" : "Knihovna je zatím prázdná"}
          </p>
          <p className="text-[15px] leading-[21px] font-medium tracking-[-0.014em] text-muted">
            {view === "drafts"
              ? "Koncept vznikne, když příspěvek v editoru uložíš bez odeslání ke schválení."
              : "Tady se objeví koncepty, naplánované a vydané příspěvky i nahrané podklady."}
          </p>
        </div>
      )}

      {view === "all" && assets && assets.length > 0 && (
        <section aria-labelledby="podklady" className="mt-[42px]">
          <h2 id="podklady" className="text-[22px] leading-[30px] font-bold tracking-[-0.025em] text-ink">
            Podklady
          </h2>
          <ul className="mt-[14px] grid grid-cols-2 gap-x-5 gap-y-[22px] lg:grid-cols-4">
            {assets.map((asset) => (
              <li key={asset.id}>
                <AssetCard asset={asset} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {view === "drafts" && (
        <aside className="relative mt-[52px] h-[113px] rounded-[18px] border border-line bg-paper">
          <BookmarkIcon size={28} className="absolute top-[38px] left-[26px] text-primary" />
          <p className="absolute top-[24px] left-[78px] text-[19px] leading-[26px] font-bold tracking-[-0.014em] text-ink">
            Koncept v kalendáři ještě neznamená vydání.
          </p>
          <p className="absolute top-[60px] left-[78px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] text-text">
            Automatické vydání spustí až schválení konkrétní verze a termínu.
          </p>
          <Link
            href="/plan"
            className="absolute top-[33px] right-[28px] flex h-[42px] w-[170px] items-center justify-center gap-2 rounded-[12px] bg-primary text-[15px] leading-[21px] font-semibold tracking-[-0.014em] text-on-primary transition-[filter] duration-200 hover:brightness-[1.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <CalendarIcon size={18} />
            Zpět do plánu
          </Link>
        </aside>
      )}
    </>
  );
}

function Tab({
  href,
  active,
  width,
  icon,
  children,
}: {
  href: string;
  active: boolean;
  width: number;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      style={{ width }}
      className={clsx(
        "flex items-center justify-center gap-2 rounded-[9px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary",
        active ? "bg-hint text-on-hint" : "text-text hover:bg-hint/50",
      )}
    >
      {icon}
      {children}
    </Link>
  );
}

/** 321 × 300 card, 20 px radius; 297 × 164 picture at 11 px; title, meta, state and an open arrow. */
function LibraryCard({ item }: { item: LibraryItem }) {
  return (
    <Link
      href={item.href}
      className="group relative block h-[300px] rounded-[20px] border border-line bg-paper p-[11px] shadow-[0_3px_4.5px_#0f1a3d08] transition-shadow duration-200 hover:shadow-[0_6px_14px_#0f1a3d14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <PostMediaView media={item.media} sizes="297px" className="h-[164px] w-full rounded-[12px]" />
      <p className="mt-4 ml-[7px] truncate text-[18px] leading-[25px] font-bold tracking-[-0.014em] text-ink">{item.title}</p>
      <p className="mt-1 ml-[7px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
        {`${item.meta[0]}  /  ${item.meta[1]}`}
      </p>
      <div className="absolute bottom-[17px] left-[18px]">
        <StateBadge state={item.state} />
      </div>
      <ArrowUpRightIcon
        size={19}
        className="absolute bottom-[23px] left-[277px] text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
      />
    </Link>
  );
}

/** An uploaded file: the same card as a post, with the file name and when it was uploaded. */
function AssetCard({ asset }: { asset: LibraryAsset }) {
  return (
    <a
      href={asset.url}
      target="_blank"
      rel="noreferrer"
      className="group relative block h-[300px] rounded-[20px] border border-line bg-paper p-[11px] shadow-[0_3px_4.5px_#0f1a3d08] transition-shadow duration-200 hover:shadow-[0_6px_14px_#0f1a3d14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {asset.kind === "image" && asset.url ? (
        <PostMediaView media={{ kind: "photo", src: asset.url }} sizes="297px" className="h-[164px] w-full rounded-[12px]" />
      ) : asset.kind === "video" && asset.url ? (
        <video src={asset.url} muted preload="metadata" className="h-[164px] w-full rounded-[12px] bg-well object-cover" />
      ) : (
        <PostMediaView media={{ kind: "tile", lines: ["PDF", ""], icon: "layers" }} sizes="297px" className="h-[164px] w-full rounded-[12px]" />
      )}
      <p className="mt-4 ml-[7px] truncate text-[18px] leading-[25px] font-bold tracking-[-0.014em] text-ink">{asset.fileName}</p>
      <p className="mt-1 ml-[7px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
        {`${asset.meta[0]}  /  ${asset.meta[1]}`}
      </p>
      <ArrowUpRightIcon
        size={19}
        className="absolute bottom-[23px] left-[277px] text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
      />
    </a>
  );
}
