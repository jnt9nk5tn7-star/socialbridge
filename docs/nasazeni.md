# Nasazení na Vercel a Supabase

Dva projekty na Vercelu ze stejného repozitáře a jeden projekt Supabase:

| Vercel projekt | Root Directory | Co obsahuje | Cron (vercel.json) |
| --- | --- | --- | --- |
| `socialbridge` | `.` (kořen) | web `/`, přihlášení, aplikace `/plan`, API, worker | `/api/cron/publish` každou minutu, `/api/cron/metrics` každou hodinu, `/api/cron/tokens` denně ve 3:30 UTC |
| `socialbridge-admin` | `admin` | správa instancí, monitoring, tickety (zatím jen API) | `/api/cron/jobs` každou minutu, `/api/cron/monitoring` každých 5 minut |

Worker nemá vlastní server: běží jako Vercel Cron, který volá `/api/cron/*`. Vercel posílá hlavičku
`Authorization: Bearer $CRON_SECRET` sám, pokud je proměnná `CRON_SECRET` v projektu nastavená.

## Tarif Vercelu

Cron častější než jednou denně jde jen na tarifu **Pro**. Na Hobby nasazení s `vercel.json` výše
**selže** („Hobby accounts are limited to daily cron jobs“). Hobby je navíc jen pro nekomerční použití,
takže pro pilotního zákazníka je potřeba Pro.

Náhrada bez Pro: odstranit `crons` z obou `vercel.json` a volat stejné adresy z Supabase (`pg_cron` +
`pg_net`, `net.http_get` s hlavičkou Authorization) nebo z externího plánovače. Na kódu se nic nemění.

## Pořadí mergů

Všechny větve se spojí bez konfliktů a výsledek projde `npm run typecheck` i `next build` (ověřeno
19. 12. 2026 zkušebním mergem).

1. PR #3 (plán obsahu) → `feat/phase-1-foundation`
2. PR #4 (backend, konektory, worker) → `feat/phase-1-foundation`
3. PR #5 (web a přihlášení) → `feat/phase-1-foundation` (poptávka potřebuje tabulku z PR #4)
4. PR #1 (`feat/phase-1-foundation`) → `main`
5. PR #2 (admin) → `main`
6. PR s tímto dokumentem a `admin/vercel.json` → `main`

Vercel nasazuje produkci z `main`. Každý PR dostane náhledové nasazení (Preview), dokud se nemerguje.

## Supabase (jednou)

1. Nový projekt, region **Central EU (Frankfurt)**. Uložit si heslo databáze.
2. Migrace: na svém počítači v kořeni repa
   `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push`.
   Pořadí řeší časová razítka souborů v `supabase/migrations` (workspaces → control → obsah → média → poptávky).
3. **Authentication → URL Configuration**
   - Site URL: `https://<doména aplikace>`
   - Redirect URLs: `https://<doména aplikace>/**`, `https://<doména adminu>/**` a pro náhledy
     `https://*-<tým>.vercel.app/**`
4. **Authentication → Email Templates → Confirm signup**: v těle musí být `{{ .Token }}`
   (registrace ověřuje šestimístný kód).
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
4. Domény: např. `app.spacek.digital`/vlastní doména pro aplikaci a `admin.…` pro admin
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

## Co po nasazení zatím nefunguje

- Stránky aplikace (`/plan`, `/knihovna`, `/vysledky`…) běží na ukázkových datech a nejsou chráněné
  přihlášením (ochrana přes `proxy.ts` je naplánovaná ve fázi 3). Neposílat odkaz zákazníkovi jako hotovou aplikaci.
- Admin nemá uživatelské rozhraní, jen API.
- Aplikace zatím nevolá admin `/api/intake/tickets` („Nahlásit problém“).

## Kontrola po nasazení

- `https://<doména aplikace>/api/health` vrací `{"status":"ok"}`, stejně tak admin `/api/health`.
- **Vercel → Settings → Cron Jobs** ukazuje 3 joby u aplikace a 2 u adminu; v Logs běží `/api/cron/publish` každou minutu s odpovědí 200.
- Registrace pošle e-mail s kódem, po ověření přesměruje na `/plan`.
- Poptávka na `/poptavka` založí řádek v `public.inquiries`.
