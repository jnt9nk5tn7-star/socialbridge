import { Suspense } from "react";
import { PlanView } from "@/components/plan/PlanView";
import { accountsNeedingRenewal, canEditContent, listAccounts, listMonthThemes, listPlannedPosts, listPlanResultSummaries } from "@/lib/data";
import { demoAccountsNeedingRenewal, demoPosts, demoThemes, demoToday } from "@/lib/demo";
import { demoPlanSummaries } from "@/lib/demo-results";
import { isDemoMode, requireWorkspace, todayIn } from "@/lib/session";

export default function PlanPage() {
  return (
    <Suspense>
      <Plan />
    </Suspense>
  );
}

/** Shifts a YYYY-MM-DD date by whole months (day clamped to the 1st, enough for a range edge). */
function monthEdge(today: string, months: number) {
  const [y, m] = today.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + months, 1));
  return d.toISOString().slice(0, 10);
}

async function Plan() {
  if (isDemoMode()) {
    // The prototype's sample data is pinned to its own "today".
    return (
      <PlanView
        today={demoToday}
        posts={demoPosts}
        themes={demoThemes}
        renewNetwork={demoAccountsNeedingRenewal[0]}
        resultSummaries={demoPlanSummaries}
      />
    );
  }
  const { workspace } = await requireWorkspace();
  const today = todayIn(workspace.timeZone);
  const year = Number(today.slice(0, 4));
  // The plan pages through weeks, months and quarters on the client: load a year around today.
  const [posts, themes, themesNext, renew, summaries, accounts] = await Promise.all([
    listPlannedPosts({ workspaceId: workspace.id, from: monthEdge(today, -6), to: monthEdge(today, 13) }),
    listMonthThemes({ workspaceId: workspace.id, year }),
    listMonthThemes({ workspaceId: workspace.id, year: year + 1 }),
    accountsNeedingRenewal(workspace.id),
    listPlanResultSummaries(workspace),
    listAccounts(workspace.id, workspace.name),
  ]);
  const networks = new Set([...accounts.map((a) => a.network), ...posts.map((p) => p.network)]);
  return (
    <PlanView
      today={today}
      posts={posts}
      themes={[...themes, ...themesNext]}
      renewNetwork={renew[0]}
      resultSummaries={summaries}
      canCreate={canEditContent(workspace.role)}
      networks={[...networks]}
    />
  );
}
