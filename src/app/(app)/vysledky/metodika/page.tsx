import { Suspense } from "react";
import { MethodView } from "@/components/results/MethodView";
import { isDemoMode, requireWorkspace } from "@/lib/session";

async function Content() {
  if (isDemoMode()) return <MethodView />;
  const { workspace } = await requireWorkspace();
  return <MethodView brand={workspace.name} />;
}

/** "24 / Jak číst výsledky". */
export default function MethodPage() {
  return (
    <Suspense>
      <Content />
    </Suspense>
  );
}
