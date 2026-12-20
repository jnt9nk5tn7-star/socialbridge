import { Suspense } from "react";
import { getBrand } from "./source";

async function Brand({ text, gap }: { text: string; gap: string }) {
  const brand = await getBrand();
  return <>{`${brand.name}${gap}${text}`}</>;
}

/** "Sever Outdoor   /   …": the subtitle of a settings page, with the workspace's name. */
export function BrandSubtitle({ text, gap = "   /   " }: { text: string; gap?: string }) {
  return (
    <Suspense fallback={text}>
      <Brand text={text} gap={gap} />
    </Suspense>
  );
}
