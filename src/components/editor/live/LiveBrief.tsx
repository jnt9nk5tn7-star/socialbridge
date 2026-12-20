"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { saveBriefAction } from "@/app/(app)/prispevky/actions";
import { BookmarkIcon, FileIcon, ImageIcon, PencilIcon, PlayIcon, PlusIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import type { EditorPost } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type Network, type PostFormat } from "@/lib/domain";
import { EditorHeader } from "../EditorHeader";
import { PostStepper } from "../PostStepper";
import { networksTitle, textsCount, variantsCount } from "../routes";
import { defaultFormat, LIVE, liveSteps, ratio } from "./shared";
import { uploadMedia, type UploadedMedia } from "./upload";

export type LiveAccount = { id: string; network: Network; name: string; handle: string | null; status: string };

const CHIP_TONES = ["bg-hint text-primary", "bg-lilac text-purple", "bg-mint text-green", "bg-well text-text"];
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

type Chosen = { accountId: string; time: string; format: PostFormat };

/**
 * "07 / Nový příspěvek" on real data: the brief card becomes the form (title, picture, brief),
 * the networks card picks the connected profiles and their times. Same layout as the prototype.
 */
export function LiveBrief({
  post,
  accounts,
  workspaceName,
  author,
  approver,
  today,
}: {
  post: EditorPost | null;
  accounts: LiveAccount[];
  workspaceName: string;
  author: string;
  approver: string;
  today: string;
}) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [brief, setBrief] = useState(post?.brief ?? "");
  const [date, setDate] = useState(post?.date || today);
  const [media, setMedia] = useState<UploadedMedia[]>(
    (post?.media ?? []).filter((m) => m.kind !== "document").map((m) => ({ ...m, kind: m.kind as "image" | "video" })),
  );
  const [chosen, setChosen] = useState<Chosen[]>(
    post?.variants.map((v) => ({ accountId: v.socialAccountId, time: v.time || "09:00", format: v.format as PostFormat })) ?? [],
  );
  const [postId, setPostId] = useState(post?.id);
  const [error, setError] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const accountOf = (id: string) => accounts.find((a) => a.id === id);
  const toggle = (account: LiveAccount) =>
    setChosen((list) =>
      list.some((c) => c.accountId === account.id)
        ? list.filter((c) => c.accountId !== account.id)
        : [...list, { accountId: account.id, time: list[0]?.time ?? "09:00", format: defaultFormat(account.network, media) }],
    );
  const setTime = (accountId: string, time: string) => setChosen((list) => list.map((c) => (c.accountId === accountId ? { ...c, time } : c)));

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(undefined);
    setUploading(true);
    try {
      const added: UploadedMedia[] = [];
      for (const file of Array.from(files)) added.push(await uploadMedia(file));
      const next = [...media, ...added];
      setMedia(next);
      // Formats follow the media until the variant editor changes them.
      setChosen((list) => list.map((c) => ({ ...c, format: defaultFormat(accountOf(c.accountId)?.network ?? "instagram", next) })));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Soubor se nepodařilo nahrát.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function save(next: "editor" | "stay") {
    setError(undefined);
    startTransition(async () => {
      const result = await saveBriefAction(
        {
          id: postId,
          title,
          brief,
          date,
          mediaAssetIds: media.map((m) => m.id),
          variants: chosen.map((c) => ({ socialAccountId: c.accountId, time: c.time, format: c.format })),
        },
        next,
      );
      if (result && "error" in result) setError(result.error);
      else if (result && "id" in result && !postId) {
        setPostId(result.id);
        window.history.replaceState(null, "", LIVE.brief(result.id));
      }
    });
  }

  const cover = media[0];
  const selected = chosen.map((c) => ({ ...c, account: accountOf(c.accountId) })).filter((c) => c.account);
  const firstVariant = post?.variants[0];

  return (
    <>
      <EditorHeader
        backHref="/plan"
        backLabel="Zpět do plánu"
        title={post ? "Úprava příspěvku" : "Nový příspěvek"}
        subtitle={`${date ? longDate(fromKey(date)) : "Bez termínu"}    /    ${workspaceName}`}
        actions={
          <button
            type="button"
            onClick={() => save("stay")}
            disabled={pending || uploading}
            className={clsx(
              "flex h-11 w-[191px] items-center justify-center gap-2 rounded-[10px] border border-line bg-paper text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-nowrap text-text transition-colors duration-200 hover:bg-hint disabled:opacity-70",
              FOCUS,
            )}
          >
            <BookmarkIcon size={18} strokeWidth={2.2167} />
            Uložit koncept
          </button>
        }
      />
      <PostStepper
        className="mt-[15px]"
        steps={liveSteps({
          id: post?.id,
          author,
          content: variantsCount(selected.length),
          date,
          approver,
          firstVariant: firstVariant ? { network: firstVariant.network, id: firstVariant.id } : undefined,
        })}
        active={0}
        fullHref={post ? LIVE.timeline(post.id) : undefined}
      />

      <div className="mt-[22px] flex gap-[21px]">
        <article className="relative h-[706px] w-[831px] shrink-0 rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]">
          <label htmlFor="post-title" className="sr-only">
            Název příspěvku
          </label>
          <input
            id="post-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="Název příspěvku"
            className="absolute top-[24px] left-[21px] h-[42px] w-[789px] rounded-[10px] border border-transparent bg-transparent px-2 text-[25px] leading-[34px] font-bold tracking-[-0.025em] text-ink transition-colors outline-none placeholder:text-muted hover:border-line focus-visible:border-primary"
          />
          <p className="absolute top-[72px] left-[29px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-pre text-muted">
            {`${workspaceName}   ·   Námět od ${author}`}
          </p>

          <div className="absolute top-[121px] left-[29px] h-[334px] w-[771px] overflow-hidden rounded-[14px] bg-well">
            {cover ? (
              cover.kind === "video" ? (
                <video src={cover.url} className="size-full object-cover" muted playsInline controls />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- local preview or a signed URL
                <img src={cover.url} alt="" className="size-full object-cover" />
              )
            ) : (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={uploading}
                className={clsx("flex size-full flex-col items-center justify-center gap-3 text-muted transition-colors hover:text-primary", FOCUS)}
              >
                <ImageIcon size={32} />
                <span className="text-[17px] leading-[23px] font-bold tracking-[-0.014em]">
                  {uploading ? "Nahrávám…" : "Nahrát fotku nebo video"}
                </span>
                <span className="text-[14px] leading-[19px] font-medium">JPG, PNG, MP4 nebo MOV</span>
              </button>
            )}
            {cover && (
              <div className="absolute right-3 bottom-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  disabled={uploading}
                  className={clsx("flex h-9 items-center gap-2 rounded-[9px] bg-paper/90 px-3 text-[13px] font-bold text-ink", FOCUS)}
                >
                  <PlusIcon size={16} />
                  {uploading ? "Nahrávám…" : "Přidat soubor"}
                </button>
                <button
                  type="button"
                  onClick={() => setMedia(media.slice(1))}
                  className={clsx("flex h-9 items-center rounded-[9px] bg-paper/90 px-3 text-[13px] font-bold text-muted", FOCUS)}
                >
                  Odebrat
                </button>
              </div>
            )}
            <input ref={fileInput} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
          </div>

          <ul aria-label="Obsah balíčku" className="absolute top-[475px] left-[29px] flex h-[39px] items-center gap-[12px]">
            {selected.map((c, i) => {
              const still = c.format === "photo" || c.format === "carousel";
              return (
                <li
                  key={c.accountId}
                  className={clsx(
                    "flex h-[28px] items-center gap-[6px] rounded-[9px] px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-pre",
                    CHIP_TONES[i % CHIP_TONES.length],
                  )}
                >
                  {still ? <ImageIcon size={14} strokeWidth={1.3875} /> : <PlayIcon />}
                  {`${POST_FORMAT_LABEL[c.format]}${cover ? `   /   ${ratio(cover.width, cover.height)}` : ""}`}
                </li>
              );
            })}
            <li className="flex h-[28px] items-center gap-[6px] rounded-[9px] bg-well px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-nowrap text-text">
              <FileIcon />
              {selected.length ? textsCount(selected.length) : "Bez textů"}
            </li>
          </ul>
          <label htmlFor="post-brief" className="absolute top-[547px] left-[29px] text-[17px] leading-[23px] font-bold tracking-[-0.014em] text-ink">
            Zadání
          </label>
          <textarea
            id="post-brief"
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            maxLength={10000}
            placeholder="O čem příspěvek je, pro koho a co má čtenář udělat."
            className="absolute top-[582px] left-[21px] h-[104px] w-[789px] resize-none rounded-[10px] border border-transparent bg-transparent px-2 py-1 text-[18px] leading-[29px] font-medium tracking-[-0.014em] text-text transition-colors outline-none placeholder:text-muted hover:border-line focus-visible:border-primary"
          />
        </article>

        <div className="flex w-[492px] shrink-0 flex-col gap-[20px]">
          <section aria-labelledby="site-namet" className="rounded-[20px] border border-line bg-paper px-[24px] pt-[23px] pb-[24px] shadow-[var(--shadow-card)]">
            <h2 id="site-namet" className="text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
              {selected.length ? networksTitle(selected.length) : "Kam příspěvek půjde?"}
            </h2>
            <div className="mt-[13px] flex items-center justify-between">
              <p className="text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-nowrap text-muted">Čas i text doladíš v editoru.</p>
              <label className="flex items-center gap-2 text-[14px] leading-[19px] font-semibold text-text">
                <span className="sr-only">Den vydání</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={clsx("h-[34px] rounded-[9px] border border-line bg-well px-2 text-[14px] font-bold text-ink", FOCUS)}
                />
              </label>
            </div>

            {accounts.length === 0 ? (
              <div className="mt-[20px] rounded-[12px] bg-well px-[17px] py-[16px]">
                <p className="text-[16px] leading-[22px] font-bold tracking-[-0.014em] text-ink">Zatím nemáš připojený žádný profil</p>
                <p className="mt-1 text-[14px] leading-[19px] font-medium text-muted">Připoj firemní profil a pak sem vyber, kam příspěvek půjde.</p>
                <Link href="/nastaveni/site/pripojit" className={clsx("mt-3 inline-block rounded-[6px] text-[15px] font-bold text-primary hover:underline", FOCUS)}>
                  Připojit profil  →
                </Link>
              </div>
            ) : (
              <ul className="mt-[20px] flex flex-col gap-[14px]">
                {accounts.map((account) => {
                  const pick = chosen.find((c) => c.accountId === account.id);
                  return (
                    <li key={account.id} className={clsx("relative h-[76px] rounded-[12px] bg-well transition-opacity", !pick && "opacity-60")}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={Boolean(pick)}
                        onClick={() => toggle(account)}
                        className={clsx("absolute inset-0 rounded-[12px] text-left", FOCUS)}
                      >
                        <NetworkBadge network={account.network} size={30} className="absolute top-[23px] left-[17px]" />
                        <span className="absolute top-[16px] left-[60px] max-w-[250px] truncate text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
                          {account.name}
                        </span>
                        <span className="absolute top-[42px] left-[60px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
                          {pick ? `${NETWORK_LABEL[account.network]}   ·   ${POST_FORMAT_LABEL[pick.format]}` : `${NETWORK_LABEL[account.network]}   ·   nevybráno`}
                        </span>
                      </button>
                      {pick && (
                        <input
                          type="time"
                          aria-label={`Čas vydání: ${account.name}`}
                          value={pick.time}
                          onChange={(e) => setTime(account.id, e.target.value)}
                          className={clsx(
                            "absolute top-[20px] right-[16px] h-[36px] w-[96px] rounded-[9px] border border-line bg-paper px-2 text-[16px] font-bold text-ink",
                            FOCUS,
                          )}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {error && (
              <p role="alert" className="mt-[14px] text-[14px] leading-[19px] font-semibold text-primary">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={() => save("editor")}
              disabled={pending || uploading}
              className={clsx(
                "mt-[20px] flex h-[49px] w-full items-center justify-center gap-[8px] rounded-[12px] bg-primary text-[15px] leading-[21px] font-bold tracking-[-0.014em] text-on-primary shadow-[var(--shadow-button)] transition-[filter] duration-200 hover:brightness-[1.06] disabled:opacity-70",
                FOCUS,
              )}
            >
              <PencilIcon size={18} strokeWidth={1.3125} />
              {pending ? "Ukládám…" : "Otevřít v editoru"}
            </button>
            <Link
              href="/knihovna"
              className={clsx(
                "mt-[11px] flex h-[44px] w-full items-center justify-center gap-[8px] rounded-[12px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] text-muted transition-colors duration-200 hover:bg-well",
                FOCUS,
              )}
            >
              <ImageIcon />
              Procházet knihovnu
            </Link>
          </section>

          <aside aria-labelledby="inspirace" className="rounded-[18px] border border-line bg-paper px-[24px] py-[23px]">
            <p className="text-[12px] leading-[17px] font-bold tracking-[0.07em] whitespace-nowrap text-primary">INSPIRACE Z VÝSLEDKŮ</p>
            <h2 id="inspirace" className="mt-[18px] text-[23px] leading-[32px] font-bold tracking-[-0.025em] text-ink">
              Zatím bez výsledků
            </h2>
            <p className="mt-[10px] text-[16px] leading-[24px] font-medium tracking-[-0.014em] text-text">
              Jakmile budou mít tvoje příspěvky první výsledky, ukážeme tu, co fungovalo nejlépe.
            </p>
          </aside>
        </div>
      </div>
    </>
  );
}
