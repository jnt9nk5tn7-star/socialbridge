"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { saveBriefAction } from "@/app/(app)/prispevky/actions";
import { BookmarkIcon, FileIcon, ImageIcon, PencilIcon, PlayIcon, PlusIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import type { EditorPost } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type Network, type PostFormat } from "@/lib/domain";
import { networksTitle, textsCount, variantsCount } from "../routes";
import { defaultFormat, LIVE, liveSteps, ratio } from "./shared";
import { buttonClass, Card, FlowPage, FOCUS, FormError, LiveHeader, LiveStepper } from "./ui";
import { uploadMedia, type UploadedMedia } from "./upload";

export type LiveAccount = { id: string; network: Network; name: string; handle: string | null; status: string };

const CHIP_TONES = ["bg-hint text-primary", "bg-lilac text-purple", "bg-mint text-green", "bg-well text-text"];
const CONNECT = "/nastaveni/site/pripojit";

type Chosen = { accountId: string; time: string; format: PostFormat };

/**
 * "07 / Nový příspěvek" on real data: name, picture and brief on the left, the profiles the post
 * goes to and the day on the right. Times are set in "Termíny", texts in the editor.
 */
export function LiveBrief({
  post,
  accounts,
  workspaceName,
  author,
  approver,
  today,
  minDate,
}: {
  post: EditorPost | null;
  accounts: LiveAccount[];
  workspaceName: string;
  author: string;
  approver: string;
  /** Initial day of a new post (today or the calendar cell it was opened from). */
  today: string;
  /** The workspace's current day: earlier days cannot be picked. */
  minDate: string;
}) {
  const router = useRouter();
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
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const accountOf = (id: string) => accounts.find((a) => a.id === id);
  const toggle = (account: LiveAccount) => {
    setError(undefined);
    setChosen((list) =>
      list.some((c) => c.accountId === account.id)
        ? list.filter((c) => c.accountId !== account.id)
        : [...list, { accountId: account.id, time: list[0]?.time ?? "09:00", format: defaultFormat(account.network, media) }],
    );
  };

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

  /** Saves the brief; "editor" continues to the first network, "stay" keeps the page, a path leaves to it. */
  function save(next: "editor" | "stay" | { leaveTo: string }) {
    setError(undefined);
    setSaved(false);
    if (typeof next === "object" && !title.trim()) {
      // An empty brief can leave as is; anything typed or uploaded needs a title to be saved first.
      if (!brief.trim() && media.length === 0) return router.push(next.leaveTo);
      return setError("Doplňte název příspěvku, ať se rozpracovaný koncept uloží.");
    }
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
        next === "editor" ? "editor" : "stay",
      );
      if (result && "error" in result) return setError(result.error);
      if (result && "id" in result && !postId) {
        setPostId(result.id);
        window.history.replaceState(null, "", LIVE.brief(result.id));
      }
      if (typeof next === "object") router.push(next.leaveTo);
      else setSaved(true);
    });
  }

  const cover = media[0];
  const selected = chosen.map((c) => ({ ...c, account: accountOf(c.accountId) })).filter((c) => c.account);
  const firstVariant = post?.variants[0];
  const noAccounts = accounts.length === 0;
  const busy = pending || uploading;

  return (
    <FlowPage>
      <LiveHeader
        backHref="/plan"
        backLabel="Zpět do plánu"
        title={post ? "Úprava příspěvku" : "Nový příspěvek"}
        subtitle={`${date ? longDate(fromKey(date)) : "Bez termínu"}  ·  ${workspaceName}`}
        actions={
          <button type="button" onClick={() => save("stay")} disabled={busy} className={buttonClass("secondary")}>
            <BookmarkIcon size={16} strokeWidth={2.2167} />
            {saved ? "Uloženo" : "Uložit koncept"}
          </button>
        }
      />
      <LiveStepper
        steps={liveSteps({
          id: postId,
          author,
          content: selected.length ? variantsCount(selected.length) : "Bez sítě",
          date,
          approver,
          firstVariant: firstVariant ? { network: firstVariant.network, id: firstVariant.id } : undefined,
        })}
        active={0}
        fullHref={postId ? LIVE.timeline(postId) : undefined}
      />

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start">
        <Card label="Zadání příspěvku" className="min-w-0 flex-1">
          <label htmlFor="post-title" className="sr-only">
            Název příspěvku
          </label>
          <input
            id="post-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="Název příspěvku"
            className="-mx-2 w-[calc(100%+16px)] rounded-[9px] border border-transparent bg-transparent px-2 py-0.5 text-[20px] leading-[28px] font-bold tracking-[-0.025em] text-ink transition-colors outline-none placeholder:text-muted hover:border-line focus-visible:border-primary"
          />
          <p className="mt-0.5 text-[13px] leading-[18px] font-medium text-muted">{`${workspaceName}  ·  Námět od ${author}`}</p>

          <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div>
              <div className="relative aspect-[4/3] max-h-[340px] w-full overflow-hidden rounded-[12px] bg-well">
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
                    className={clsx("flex size-full flex-col items-center justify-center gap-2 text-muted transition-colors hover:text-primary", FOCUS)}
                  >
                    <ImageIcon size={26} />
                    <span className="text-[15px] leading-[21px] font-bold">{uploading ? "Nahrávám…" : "Nahrát fotku nebo video"}</span>
                    <span className="text-[12px] leading-[17px] font-medium">JPG, PNG, MP4 nebo MOV</span>
                  </button>
                )}
                {cover && (
                  <div className="absolute right-2 bottom-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => fileInput.current?.click()}
                      disabled={uploading}
                      className={clsx("flex h-8 items-center gap-1.5 rounded-[8px] bg-paper/90 px-2.5 text-[12px] font-bold text-ink", FOCUS)}
                    >
                      <PlusIcon size={14} />
                      {uploading ? "Nahrávám…" : "Přidat soubor"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMedia(media.slice(1))}
                      className={clsx("flex h-8 items-center rounded-[8px] bg-paper/90 px-2.5 text-[12px] font-bold text-muted", FOCUS)}
                    >
                      Odebrat
                    </button>
                  </div>
                )}
                <input ref={fileInput} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
              </div>
              {media.length > 1 && <p className="mt-1.5 text-[12px] font-medium text-muted">{`${media.length} soubory · první je titulní`}</p>}
            </div>

            <div className="flex min-h-[220px] flex-col">
              <label htmlFor="post-brief" className="text-[14px] leading-[19px] font-bold text-ink">
                Zadání
              </label>
              <textarea
                id="post-brief"
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                maxLength={10000}
                placeholder="O čem příspěvek je, pro koho a co má čtenář udělat."
                className="mt-2 min-h-[160px] w-full flex-1 resize-none rounded-[10px] border border-line bg-field px-3 py-2 text-[15px] leading-[23px] font-medium text-text transition-colors outline-none placeholder:text-muted focus-visible:border-primary"
              />
              {selected.length > 0 && (
                <ul aria-label="Obsah balíčku" className="mt-3 flex flex-wrap items-center gap-2">
                  {selected.map((c, i) => {
                    const still = c.format === "photo" || c.format === "carousel";
                    return (
                      <li
                        key={c.accountId}
                        className={clsx("flex h-7 items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] leading-[17px] font-bold whitespace-nowrap", CHIP_TONES[i % CHIP_TONES.length])}
                      >
                        {still ? <ImageIcon size={13} strokeWidth={1.3875} /> : <PlayIcon />}
                        {`${NETWORK_LABEL[c.account!.network]} · ${POST_FORMAT_LABEL[c.format]}${cover ? ` · ${ratio(cover.width, cover.height)}` : ""}`}
                      </li>
                    );
                  })}
                  <li className="flex h-7 items-center gap-1.5 rounded-[8px] bg-well px-2.5 text-[12px] leading-[17px] font-bold whitespace-nowrap text-text">
                    <FileIcon />
                    {textsCount(selected.length)}
                  </li>
                </ul>
              )}
            </div>
          </div>
        </Card>

        <Card labelledBy="site-namet" className="w-full shrink-0 lg:w-[360px]">
          <h2 id="site-namet" className="text-[16px] leading-[22px] font-bold tracking-[-0.02em] text-ink">
            {selected.length ? networksTitle(selected.length) : "Kam příspěvek půjde?"}
          </h2>

          {noAccounts ? (
            <div className="mt-3 rounded-[12px] bg-well px-4 py-3">
              <p className="text-[14px] leading-[19px] font-bold text-ink">Zatím nemáš připojený žádný profil</p>
              <p className="mt-1 text-[13px] leading-[18px] font-medium text-muted">
                Příspěvek můžeš rozepsat a uložit jako koncept. Do editoru textů pro sítě ho pošleš, až připojíš firemní profil.
              </p>
            </div>
          ) : (
            <>
              <p className="mt-1 text-[13px] leading-[18px] font-medium text-muted">Vyber profily. Časy nastavíš v kroku Termíny.</p>
              <ul className="mt-3 flex flex-col gap-2">
                {accounts.map((account) => {
                  const pick = chosen.find((c) => c.accountId === account.id);
                  return (
                    <li key={account.id}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={Boolean(pick)}
                        onClick={() => toggle(account)}
                        className={clsx(
                          "flex w-full items-center gap-3 rounded-[12px] border px-3 py-2 text-left transition-colors duration-200",
                          pick ? "border-primary/50 bg-hint" : "border-transparent bg-well hover:border-line",
                          FOCUS,
                        )}
                      >
                        <NetworkBadge network={account.network} size={26} />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-[14px] leading-[19px] font-bold text-ink">{account.name}</span>
                          <span className="truncate text-[12px] leading-[17px] font-medium text-muted">
                            {pick ? `${NETWORK_LABEL[account.network]} · ${POST_FORMAT_LABEL[pick.format]}` : NETWORK_LABEL[account.network]}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={clsx(
                            "flex size-5 shrink-0 items-center justify-center rounded-[6px] border text-[12px] font-bold",
                            pick ? "border-primary bg-primary text-on-primary" : "border-line bg-paper",
                          )}
                        >
                          {pick ? "✓" : ""}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          <label className="mt-4 flex items-center justify-between gap-3 text-[13px] leading-[18px] font-semibold text-muted">
            Den vydání
            <input type="date" value={date} min={minDate} onChange={(e) => setDate(e.target.value)} className={clsx("h-9 rounded-[9px] border border-line bg-well px-2 text-[14px] font-bold text-ink", FOCUS)} />
          </label>

          <div className="mt-4 flex flex-col gap-2">
            <FormError>{error}</FormError>
            {noAccounts ? (
              <button type="button" onClick={() => save({ leaveTo: CONNECT })} disabled={busy} className={buttonClass("primary", "w-full")}>
                <PlusIcon size={16} />
                {pending ? "Ukládám…" : "Připojit profil"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => (selected.length ? save("editor") : setError("Vyber aspoň jeden profil, kam příspěvek půjde."))}
                disabled={busy}
                aria-disabled={!selected.length}
                className={buttonClass("primary", clsx("w-full", !selected.length && "opacity-60"))}
              >
                <PencilIcon size={16} strokeWidth={1.3125} />
                {pending ? "Ukládám…" : "Pokračovat na texty"}
              </button>
            )}
          </div>
        </Card>
      </div>
    </FlowPage>
  );
}
