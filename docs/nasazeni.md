# Nasazení na Vercel a Supabase

Dva projekty na Vercelu (tarif Hobby) ze stejného repozitáře a jeden projekt Supabase:

| Vercel projekt | Root Directory | Co obsahuje |
| --- | --- | --- |
| `socialbridge` | `.` (kořen) | web `/`, přihlášení, aplikace `/plan`, API, worker |
| `socialbridge-admin` | `admin` | správa instancí, monitoring, tickety (zatím jen API) |

## Plánované úlohy (worker)

Worker nemá vlastní server. Hobby na Vercelu dovoluje cron jen jednou denně, proto úlohy plánuje
Supabase: `pg_cron` volá přes `pg_net` HTTP adresy aplikace a adminu s hlavičkou
`Authorization: Bearer <CRON_SECRET>`. Nastavuje to migrace `20261219220000_scheduled_jobs.sql`,
`vercel.json` už žádné crony nemá.

| Úloha (cron.job) | Adresa | Kdy (UTC) |
| --- | --- | --- |
| `app-publish` | aplikace `/api/cron/publish` | každou minutu |
| `app-metrics` | aplikace `/api/cron/metrics` | každou hodinu |
| `app-tokens` | aplikace `/api/cron/tokens` | denně 3:30 |
| `admin-jobs` | admin `/api/cron/jobs` | každou minutu |
| `admin-monitoring` | admin `/api/cron/monitoring` | každých 5 minut |
| `cron-history-cleanup` | maže historii běhů starší 7 dní | denně 4:15 |

Adresy a tajné klíče jsou ve Supabase Vault. Dokud tam nejsou, úlohy běží naprázdno a nic nevolají.
Nastavení po nasazení (SQL editor, hodnoty stejné jako `CRON_SECRET` ve Vercelu):

```sql
select vault.create_secret('https://<doména aplikace>', 'app_url');
select vault.create_secret('<CRON_SECRET aplikace>', 'app_cron_secret');
select vault.create_secret('https://<doména adminu>', 'admin_url');
select vault.create_secret('<CRON_SECRET adminu>', 'admin_cron_secret');
-- jen pokud je nasazení za Vercel Authentication (náhledy):
select vault.create_secret('<Protection Bypass for Automation>', 'app_bypass');
```

Změna hodnoty: `select vault.update_secret((select id from vault.secrets where name = 'app_url'), 'https://…');`

Kontrola: `select jobname, status, return_message, start_time from cron.job_run_details order by start_time desc limit 20;`
a odpovědi z Vercelu `select status_code, content, created from net._http_response order by created desc limit 20;`.

Pozor: Vercel Hobby je podle podmínek jen pro nekomerční použití. Pro ostrý provoz s pilotním
zákazníkem bude potřeba přejít na Pro; plánování přes Supabase může zůstat i potom.

## Pořadí mergů

Všechny větve se spojí bez konfliktů a výsledek projde `npm run typecheck` i `next build` (ověřeno
19. 12. 2026 zkušebním mergem).

1. PR #3 (plán obsahu) → `feat/phase-1-foundation`
2. PR #4 (backend, konektory, worker) → `feat/phase-1-foundation`
3. PR #5 (web a přihlášení) → `feat/phase-1-foundation` (poptávka potřebuje tabulku z PR #4)
4. PR #1 (`feat/phase-1-foundation`) → `main`
5. PR #2 (admin) → `main`
6. PR #6 (tento návod a plánované úlohy) → `main`. Obsahuje i commity PR #4, ty po jeho mergi z rozdílu zmizí.

Vercel nasazuje produkci z `main`. Každý PR dostane náhledové nasazení (Preview), dokud se nemerguje.

## Supabase (jednou)

1. Nový projekt, region **Central EU (Frankfurt)**. Uložit si heslo databáze.
2. Migrace (včetně plánovaných úloh): na svém počítači v kořeni repa
   `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push`.
   Pořadí řeší časová razítka souborů v `supabase/migrations` (workspaces → control → obsah → média → poptávky).
3. **Authentication → URL Configuration**
   - Site URL: `https://<doména aplikace>`
   - Redirect URLs: `https://<doména aplikace>/**`, `https://<doména adminu>/**` a pro náhledy
     `https://*-<tým>.vercel.app/**`
4. **Authentication → Email Templates → Confirm signup**: v těle musí být `{{ .Token }}`
   (registrace ověřuje šestimístný kód).
   **Invite user**: odkaz může zůstat výchozí `{{ .ConfirmationURL }}` (vede na `/prijmout-pozvanku`),
   nebo `{{ .SiteURL }}/prijmout-pozvanku?token_hash={{ .TokenHash }}&type=invite`. Pozvánky do týmu
   (`/nastaveni/uzivatele/pozvat`) posílá server přes `auth.admin.inviteUserByEmail`, takže potřebují
   `SUPABASE_SECRET_KEY` a SMTP. Kdo už účet má, e-mail nedostane: přístup se mu přidá při příštím přihlášení.
5. **Authentication → SMTP**: vlastní SMTP (např. pro spacek.digital). Vestavěný odesílatel Supabase
   pošle jen pár e-mailů za hodinu a hodí se jen na zkoušku.
6. **Settings → API Keys**: zkopírovat Publishable key a Secret key.
   **Connect → Transaction pooler**: zkopírovat URI (port 6543) pro admin.
7. První admin (až bude k čemu, admin zatím nemá UI ani zápis MFA): zaregistrovat se v aplikaci a v SQL editoru spustit
   `insert into control.admin_users (user_id, role) values ('<auth.users.id>', 'owner');`

## Vercel (jednou)

1. **Add New → Project →** repo `socialbridge`, Root Directory `.`, framework Next.js. Vyplnit proměnné
   níže a nasadit.
2. Znovu **Add New → Project →** stejné repo, Root Directory `admin`. Nechat zapnuté
   „Include files outside the root directory“ (admin čte `../supabase/migrations`).
3. U obou: **Settings → Functions → Function Region** `fra1` (Frankfurt, u databáze).
4. Domény (lze i výchozí `*.vercel.app`): např. `app.spacek.digital`/vlastní doména pro aplikaci a `admin.…` pro admin
   (**Settings → Domains**). Doménu pak doplnit do `NEXT_PUBLIC_APP_URL`, `SHARED_APP_URL` a do Supabase.
5. Volitelně **Settings → Git → Ignored Build Step**, aby se projekty nestavěly zbytečně:
   aplikace `git diff --quiet HEAD^ HEAD -- . ':!admin'`, admin `git diff --quiet HEAD^ HEAD -- . ../supabase/migrations`.

## Proměnné prostředí

Vygenerovat tajné hodnoty: `openssl rand -base64 32`.

### Aplikace (`socialbridge`)

| Proměnná | Hodnota | Povinná |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` | ano |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key | ano |
| `SUPABASE_SECRET_KEY` | Secret key | ano |
| `NEXT_PUBLIC_APP_URL` | `https://<doména aplikace>` (bez lomítka na konci) | ano |
| `TOKEN_ENCRYPTION_KEY` | náhodných 32 bajtů base64; po spuštění neměnit | ano |
| `CRON_SECRET` | náhodný řetězec | ano |
| `SOCIAL_CONNECTORS_MODE` | `sandbox` (zatím), později `live` | ano |
| `META_APP_ID`, `META_APP_SECRET` | z Meta appky; bez nich běží IG a FB na mocku | ne |
| `META_GRAPH_VERSION` | `v26.0` | ne |
| `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` | z TikTok sandbox appky | ne |
| `TIKTOK_AUDITED` | `false` | ne |
| `SOCIAL_CONNECTOR_<SÍŤ>` | `mock` nebo `live` pro jednu síť | ne |
| `APP_VERSION` | verze hlášená na `/api/health` (jinak z package.json) | ne |
| `ANTHROPIC_API_KEY` | klíč ke Claude API pro návrhy textů („Upravit text“); bez něj se tlačítko neukáže | ne |

Klíč ke Claude API: v [Claude Console](https://platform.claude.com) → Settings → API Keys vytvoř klíč (nejlépe ve vlastním workspace „Social Bridge“ s měsíčním limitem útraty) a vlož ho do Vercelu jako `ANTHROPIC_API_KEY` pro Production i Preview, typ Sensitive. Po uložení je potřeba nový deploy. Návrhy píše model `claude-opus-5-5`; jedno „Navrhnout verze“ vyjde zhruba na 1–2 Kč podle délky zadání a fotky.

Doporučené časy vydání nepotřebují žádný klíč: počítají se z výsledků vlastních vydaných příspěvků profilu (aspoň 6 s čísly po 72 hodinách) a dají se vypnout v Nastavení → Publikování („Navrhovat čas vydání“).

OAuth redirect URI pro Meta a TikTok: `https://<doména aplikace>/api/connections/<síť>/callback`.

### Admin (`socialbridge-admin`)

| Proměnná | Hodnota | Povinná |
| --- | --- | --- |
| `DATABASE_URL` | URI z Transaction pooleru (port 6543) | ano |
| `NEXT_PUBLIC_SUPABASE_URL` | stejné jako u aplikace | ano |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key (admin má starší název proměnné) | ano |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key | ano |
| `CRON_SECRET` | vlastní náhodný řetězec (min. 16 znaků) | ano |
| `CONTROL_SHARED_APP_TOKEN` | náhodný řetězec (min. 16 znaků) | ano |
| `SHARED_APP_URL` | `https://<doména aplikace>` | ano |
| `ADMIN_REQUIRE_MFA` | `true` | ne (výchozí true) |
| `SUPABASE_MANAGEMENT_TOKEN`, `SUPABASE_ORG_SLUG` | jen pro dedikované instance | ne |
| `TARGET_APP_VERSION`, `SLACK_WEBHOOK_URL` | volitelné | ne |

Proměnné nastavit pro Production i Preview. Preview nasazení sdílí stejnou databázi; pokud to nevadí
v pilotu, stačí jeden projekt Supabase, jinak druhý projekt jen pro Preview.

## Testovací náhled

Vercel nasadí každou větev jako náhled (Preview), chráněný přihlášením do Vercelu. Větev
`claude/project-thread-1bwlg1` (PR #6) spojuje všechny otevřené PR, takže její náhled ukazuje web,
aplikaci, backend i admin API najednou. Odkaz na náhled píše Vercel do PR #6.

Bez proměnných Supabase funguje web, ukázka a aplikace na ukázkových datech; registrace, přihlášení
a poptávka potřebují Supabase.

### Testovací náhled se Supabase Free

Stav 20. 12. 2026: Supabase `socialbridge-test` (Free, Frankfurt) je založený přes Vercel Marketplace,
který sám doplnil proměnné `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_SECRET_KEY` a další do Production i Preview.
Migrace jsou nahrané (včetně záznamu v `supabase_migrations.schema_migrations`), adresy přihlášení
nastavené a `NEXT_PUBLIC_APP_URL` je nastavená pro Preview. 21. 12. přibyly `TOKEN_ENCRYPTION_KEY`
a `CRON_SECRET` (Production i Preview). Chybí SMTP a tajemství ve Vault (kroky 4, 6 a 7 níže).

Limity Free, které nás týkají: 2 projekty, 500 MB databáze, 1 GB úložiště, žádné zálohy, pauza
po týdnu bez aktivity (úlohy pg_cron volají aplikaci a ta Supabase, takže by k pauze dojít nemělo).
U nových Free projektů nejde s vestavěným e-mailem upravit šablony, takže v e-mailu nebude kód
`{{ .Token }}`. Vestavěný e-mail navíc posílá jen členům týmu v Supabase a nejvýš 2 za hodinu.
Pro registraci s kódem je proto potřeba vlastní SMTP (např. Resend, zdarma 3 000 e-mailů měsíčně).

1. Supabase → New project: tarif Free, region Central EU (Frankfurt), uložit heslo databáze.
2. Migrace z větve `claude/project-thread-1bwlg1`: `npx supabase login`,
   `npx supabase link --project-ref <ref>`, `npx supabase db push`.
3. Authentication → URL Configuration: Site URL = adresa náhledu, Redirect URLs
   `https://socialbridge-git-claude-project-thread-1bwlg1-jakub-cech1.vercel.app/**` a `https://*-jakub-cech1.vercel.app/**`.
4. SMTP (Resend): ověřit doménu v Resendu (DNS záznamy), vytvořit API klíč; v Supabase Authentication →
   SMTP Settings: host `smtp.resend.com`, port `465`, uživatel `resend`, heslo = API klíč, odesílatel
   např. `no-reply@spacek.digital`. Pak v šabloně Confirm signup přidat `{{ .Token }}`.
5. Vercel → socialbridge → Settings → Environment Variables (prostředí Preview): proměnné aplikace z tabulky
   níže, `NEXT_PUBLIC_APP_URL` = adresa náhledu, `SOCIAL_CONNECTORS_MODE=sandbox`.
6. Vercel → Settings → Deployment Protection → Protection Bypass for Automation: vytvořit tajemství.
7. Supabase SQL editor: `app_url` (adresa náhledu), `app_cron_secret` (= `CRON_SECRET`) a
   `app_bypass` (tajemství z kroku 6) přes `vault.create_secret`.
8. Vercel → Deployments → poslední náhled → Redeploy (proměnné `NEXT_PUBLIC_*` se čtou při buildu).

## Co po nasazení zatím nefunguje

- Stránky aplikace (`/plan`, `/knihovna`, `/vysledky`…) běží na ukázkových datech a nejsou chráněné
  přihlášením (ochrana přes `proxy.ts` je naplánovaná ve fázi 3). Neposílat odkaz zákazníkovi jako hotovou aplikaci.
- Admin nemá uživatelské rozhraní, jen API.
- Aplikace zatím nevolá admin `/api/intake/tickets` („Nahlásit problém“).

## Kontrola po nasazení

- `https://<doména aplikace>/api/health` vrací `{"status":"ok"}`, stejně tak admin `/api/health`.
- Po vložení tajemství do Vault: v `cron.job_run_details` jsou běhy se stavem `succeeded`, v `net._http_response` odpovědi 200 a ve Vercel Logs se každou minutu objeví `/api/cron/publish`.
- Registrace pošle e-mail s kódem, po ověření přesměruje na `/plan`.
- Poptávka na `/poptavka` založí řádek v `public.inquiries`.
