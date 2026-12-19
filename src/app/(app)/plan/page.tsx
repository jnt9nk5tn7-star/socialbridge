import { io } from "next/cache";
import { Suspense } from "react";
import { PlanView } from "@/components/plan/PlanView";
import { demoAccountsNeedingRenewal } from "@/lib/demo";

/** Workspace time zone; the prototype plans in "Praha · SEČ". */
const WORKSPACE_TIME_ZONE = "Europe/Prague";

export default function PlanPage() {
  return (
    <Suspense>
      <Plan />
    </Suspense>
  );
}

async function Plan() {
  await io();
  // en-CA formats as YYYY-MM-DD
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: WORKSPACE_TIME_ZONE }).format(new Date());
  return <PlanView today={today} renewNetwork={demoAccountsNeedingRenewal[0]} />;
}
