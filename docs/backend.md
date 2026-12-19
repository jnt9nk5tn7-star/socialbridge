# Backend: data, connectors and the worker

## Data model (`supabase/migrations/20261219210000_content_publishing.sql`)

| Table | What it holds |
| --- | --- |
| `social_accounts` | Connected business profiles (Facebook page, Instagram professional account, LinkedIn organization, TikTok account). Personal profiles cannot be stored: the `kind` column only allows business kinds. |
| `social_account_secrets` | Encrypted tokens (AES-256-GCM, `TOKEN_ENCRYPTION_KEY`). No RLS policy: only the server reads it. |
| `oauth_states` | One sign-in round trip: state, PKCE verifier, the offered profiles. Server only. |
| `campaigns` | Campaigns with dates and a cover picture (month themes in the quarterly view). |
| `media_assets` | The media library; files in the private Storage bucket `media`, path `<workspace_id>/…`. |
| `posts` | One post: title, brief, state (`post_state` = `POST_STATES`), publish time, campaign, assigned approver. |
| `post_variants` | One variant per connected profile: text, caption options, format, aspect ratio, its own publish time (null = the post's), first comment, link, network options. |
| `post_media` | Media of a post; `variant_id` null = shared, else only for that variant. |
| `post_approvals`, `post_comments` | Approval rounds and the discussion under a post. |
| `publications`, `publication_attempts` | One publication per variant once scheduled, and every try at the network. |
| `post_metrics`, `account_metrics_daily` | Common metrics (impressions, reach, views, likes, comments, shares, saves, clicks, engagement) plus the raw answer, one row per post or profile per day. |

`inquiries` (`20261219210200_inquiries.sql`) holds the website's inquiry form: anon and signed-in users may only insert a new one (status `new`, source `web`), only the service role reads.

`workspaces` gains `suspended_at` (admin contract) and `requires_approval` (default on).

### Post states

```
draft ──submit──▶ pending_approval ──approve──▶ scheduled ──worker──▶ published
  ▲                     │                          │                    ▲
  │                     └─changes_requested──▶ changes_requested        │
  └──────────────unschedule──────────────────────┘      awaiting_confirmation (TikTok inbox)
```

Only these functions change the state: `submit_post_for_approval`, `decide_post_approval` (owner, admin, approver),
`schedule_post` (straight away when the workspace needs no approval, the post was approved, or the user is owner/admin),
`unschedule_post`. A trigger refuses any other state change from the browser.

### Roles

Members read everything in their workspace. Owners, admins and editors write content. Approvers comment and decide.
Owners and admins connect and disconnect profiles. A suspended workspace locks its members out and the worker skips it.

### Approval details (`20261219210400_approvals_detail.sql`)

- An approval round keeps the author's note and a decision deadline; `decide_post_approval_by_network` records a decision per variant (one returned network returns the post).
- Manual variants (`post_variants.manual`) are never sent by the worker: when due they wait in "Čeká na potvrzení" until someone calls `confirm_manual_publication`.
- Every caption change is a new version in `post_variant_revisions`; `activity_events` is the team feed (state changes, comments, publishing).
- A story's title card is `post_variants.settings.story` = `{ title, question }` (`savePostDraft` variant field `story`).
- People: `profiles.feminine`, `name_forms` (Czech cases), `avatar_tone`, `workspace_members.job_title`.
- Data functions: `listReviewPosts` (ReviewPost), `listTeamActivity` (TeamActivity), `getDraftApproval` (DraftApproval), `decideByNetwork`, `confirmManualPublication`.

## Connectors (`src/lib/connectors`)

Every network implements the same `Connector` interface: `authorizationUrl`, `connect`, `refresh`, `publish`,
`checkPublish`, `fetchMetrics`. `registry.ts` picks the implementation:

| Network | `SOCIAL_CONNECTORS_MODE=sandbox` | `live` |
| --- | --- | --- |
| Instagram, Facebook | Meta app in development mode if `META_APP_ID` is set, else mock | Meta app |
| TikTok | TikTok sandbox app if `TIKTOK_CLIENT_KEY` is set, else mock (posts stay private) | TikTok app |
| LinkedIn | mock | not available until the Community Management API is approved |

`SOCIAL_CONNECTOR_<NETWORK>=mock|live` overrides one network. A profile remembers which connector connected it,
so mock profiles never reach a real API.

The mock connector signs in through `/api/connections/mock/authorize`, publishes instantly (videos and TikTok go
through "processing" first) and returns metrics that grow day by day. Caption tags simulate failures:
`#mock-fail` (temporary, retried), `#mock-auth` (expired login), `#mock-reject` (refused), `#mock-slow`.

## Connecting a profile

1. `GET /api/connections/:network/start?workspace=<id>&redirect=/nastaveni/site` (owner or admin)
2. The network sends the user to `/api/connections/:network/callback`. One offered profile is connected at once;
   with more (Meta lists every page and its Instagram account), the user returns to `redirect?connect=<state>`.
3. `GET /api/connections/pending/<state>` lists the offered profiles, `POST` with `{ "profiles": ["instagram:<id>", …] }` connects the picked ones.

Callback URLs to register in the apps: `<NEXT_PUBLIC_APP_URL>/api/connections/instagram/callback`, `…/facebook/callback`, `…/tiktok/callback`.

## Worker (`src/lib/worker`)

| Job | What it does | Schedule |
| --- | --- | --- |
| `publish` | Claims due publications (`FOR UPDATE SKIP LOCKED`), renews a token about to expire, publishes, follows "processing" ones. Temporary errors back off 1, 2, 4, 8 min up to 5 attempts; an expired login flags the profile `needs_reauth` and keeps the post queued; a publication left "publishing" by a crash fails with a note instead of being sent twice. | every minute |
| `metrics` | Imports metrics of posts from the last 30 days and the profile's followers, each profile at most every 6 h. | hourly |
| `tokens` | Renews tokens that expire within 3 days. | daily |

Run them through `GET /api/cron/<job>` with `Authorization: Bearer $CRON_SECRET` (the schedule is in pg_cron, migration `20261219220000_scheduled_jobs.sql`),
or as a process: `npm run worker` (`-- --once` for one pass). The worker talks to the database only through
`worker_*` SQL functions, which only the service role may call.

## Data functions for the screens (`src/lib/data`)

`getPostDraft(postId)` returns the editor's `PostDraft` and `savePostDraft(...)` saves the whole editor (post, variants with their own times, caption options, media). `listPlannedPosts({ workspaceId, from, to, network? })` returns `PlannedPost[]` (one card per variant, local date and
time in the workspace's time zone), `listMonthThemes` returns `MonthTheme[]`, plus `getPostDetail`, `createPost`,
`upsertVariants`, `setPostMedia`, `submitForApproval`, `decideApproval`, `schedulePost`, `unschedulePost`,
`listPendingApprovals`, `listSocialAccounts`, `accountsNeedingRenewal`, `listPostResults`, `listAccountGrowth`,
`createMediaUpload`/`registerMediaAsset`/`listMediaAssets`.

## Admin contract

`public.workspaces.suspended_at`, `public.control_workspace_snapshot(uuid)` and `GET /api/health` are in place
(admin/docs/instance-contract.md, sections 2–4).

## Tests

`npm test` runs the migrations in an in-memory Postgres (PGlite) with stand-ins for Supabase's roles and auth,
and covers RLS, the approval workflow, the worker against mock connectors, and the Meta and TikTok connectors
against a simulated API.
