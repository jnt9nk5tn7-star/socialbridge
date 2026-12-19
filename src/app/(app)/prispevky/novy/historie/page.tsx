import { Suspense } from "react";
import { EditHistory } from "@/components/editor/EditHistory";
import { demoDraft, demoDraftHistory } from "@/lib/demo";
import { draftState } from "../[sit]/variant";

/** "O11 / Historie verzí": "Historie úprav" of the demo draft. */
export default function EditHistoryPage({ searchParams }: PageProps<"/prispevky/novy/historie">) {
  return (
    <Suspense>
      {searchParams.then((query) => <EditHistory draft={demoDraft} changes={demoDraftHistory} state={draftState(query)} />)}
    </Suspense>
  );
}
