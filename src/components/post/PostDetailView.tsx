import Image from "next/image";
import { PlusIcon } from "@/components/icons";
import { PrimaryButton } from "@/components/ui/Button";
import { fromKey } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, POST_STATE_LABEL, type PostDetail } from "@/lib/domain";
import { BackButton } from "./BackButton";

/**
 * "Detail příspěvku / Kalendář" (Figma 17:1537): a 795 px preview card and a 528 px
 * "Detail publikace" card, both 700 px tall with a 19 px radius, 21 px apart.
 */
export function PostDetailView({ post }: { post: PostDetail }) {
  const date = fromKey(post.date);
  const fields: [string, string][] = [
    ["Termín", `${date.getDate()}. ${date.getMonth() + 1}. ${date.getFullYear()}`],
    ["Čas vydání", post.time],
    ["Formát", POST_FORMAT_LABEL[post.format]],
    ["Stav příspěvku", POST_STATE_LABEL[post.state]],
  ];

  return (
    <>
      {/* Header row: y 107–153 in the design */}
      <div className="relative mt-[29px] h-[95px]">
        <BackButton
          fallback="/plan"
          className="absolute top-[7px] left-0 flex h-[39px] w-[83px] items-center justify-center rounded-[10px] border border-line bg-paper text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-text transition-colors duration-200 hover:bg-hint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Zpět
        </BackButton>
        <h1 className="absolute top-[2px] left-[106px] text-[32px] leading-[44px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">
          {post.title}
        </h1>
        <PrimaryButton href="/prispevky/novy" icon={<PlusIcon size={18} />} className="absolute top-0 right-0 w-[186px]">
          Nový příspěvek
        </PrimaryButton>
      </div>

      <div className="flex gap-[21px]">
        <article className="h-[700px] w-[795px] shrink-0 rounded-[19px] border border-line bg-paper p-[19px]">
          <Image
            src={post.image}
            alt=""
            width={755}
            height={428}
            priority
            className="h-[428px] w-[755px] rounded-[13px] object-cover"
          />
          <p className="mt-[30px] ml-[6px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-primary">
            {NETWORK_LABEL[post.network]}
          </p>
          <p className="mt-[33px] ml-[6px] w-[734px] text-[20px] leading-[30px] font-medium tracking-[-0.023em] text-text">
            {post.caption}
          </p>
        </article>

        <section
          aria-labelledby="detail-publikace"
          className="flex h-[700px] w-[528px] shrink-0 flex-col rounded-[19px] border border-line bg-paper px-[27px] pt-[24px]"
        >
          <h2 id="detail-publikace" className="text-[23px] leading-[32px] font-bold tracking-[-0.023em] text-ink">
            Detail publikace
          </h2>
          <dl className="mt-[46px] flex flex-col gap-[21px]">
            {fields.map(([label, value]) => (
              <div key={label} className="border-b border-line pb-[18px]">
                <dt className="text-[14px] leading-[19px] font-medium tracking-[-0.01em] text-muted">{label}</dt>
                <dd className="mt-[9px] text-[19px] leading-[26px] font-bold tracking-[-0.023em] text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-[50px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] whitespace-pre text-muted">
            {`${post.account}   /   ${post.location}`}
          </p>
          <BackButton
            fallback="/plan"
            className="mt-[80px] flex h-[52px] w-[472px] items-center justify-center rounded-[10px] bg-primary text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-on-primary transition-[filter] duration-200 hover:brightness-[1.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Zpět do kalendáře
          </BackButton>
        </section>
      </div>
    </>
  );
}
