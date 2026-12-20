import { Suspense } from "react";
import { LiveGo } from "@/components/editor/live/LiveGo";
import { isDemoMode } from "@/lib/session";
import { FullFormat } from "@/components/editor/FullFormat";
import { draftState, draftVariant, variantParams } from "../variant";

export function generateStaticParams() {
  return variantParams();
}

/** "48 / Reel přes celou výšku", "49 / Fotka přes celou výšku". */
export default function FullFormatPage({ params, searchParams }: PageProps<"/prispevky/novy/[sit]/nahled">) {
  return (
    <Suspense>
      {Promise.all([params, searchParams]).then(([{ sit }, query]) => {
        if (!isDemoMode()) return <LiveGo query={query} to="variant" network={sit} />;

        const { draft, variant } = draftVariant(sit);
        return <FullFormat draft={draft} variant={variant} state={draftState(query)} />;
      })}
    </Suspense>
  );
}
