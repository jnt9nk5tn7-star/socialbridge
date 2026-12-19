import { io } from "next/cache";
import { Suspense } from "react";
import { PlanView } from "@/components/plan/PlanView";
import { demoAccountsNeedingRenewal, demoPosts, demoThemes, demoToday } from "@/lib/demo";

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
  // Demo data is pinned to the prototype's date; real workspaces will use workspaceToday().
  const today = demoPosts.length > 0 ? demoToday : workspaceToday();
  return <PlanView today={today} posts={demoPosts} themes={demoThemes} renewNetwork={demoAccountsNeedingRenewal[0]} />;
}

function workspaceToday() {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: WORKSPACE_TIME_ZONE }).format(new Date());
}
