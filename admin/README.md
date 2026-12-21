# Social Bridge Admin

Backend pro správu klientských instancí Social Bridge: zakládání instancí, monitoring a feedback tickety. Návrh: [Návrh admin backendu pro klientské instance](https://claude.ai/artifact/629Se8XzKmemSqBm798CKy).

Je to samostatná Next.js aplikace (port 3100), nasazuje se zvlášť od hlavní aplikace, na vlastní doméně.

## Režimy instance

| Režim | Kde žije data klienta | Jak se zakládá |
| --- | --- | --- |
| `shared` (výchozí) | `public.workspaces` ve sdíleném Supabase projektu | Pozvánka vlastníka + řádek ve `workspaces` přímo přes Postgres |
| `dedicated` | Vlastní Supabase projekt klienta | Supabase Management API, migrace aplikace, ruční nasazení na hosting, pak stejné kroky jako `shared` přes SQL endpoint Management API |

## Spuštění

```bash
cd admin
npm install
cp .env.example .env.local   # vyplnit
npm run dev                  # http://localhost:3100
```

Databázové schéma je v `../supabase/migrations/20261219200000_control_plane.sql` (schéma `control`). Admin se k němu připojuje přímo přes `DATABASE_URL`, schéma není vystavené přes Data API a role `anon` a `authenticated` k němu nemají přístup.

Prvního admina založí proměnná `ADMIN_BOOTSTRAP_EMAILS`: dokud je `control.admin_users` prázdná, účet s tímto e-mailem se po přihlášení stane vlastníkem (zapíše se do auditu). Další adminy přidá vlastník, zatím v SQL:

```sql
insert into control.admin_users (user_id, role) values ('<auth.users.id>', 'owner');
```

## Rozhraní

| Cesta | Co ukazuje |
| --- | --- |
| `/prihlaseni` | Přihlášení stejným účtem jako v aplikaci (e-mail a heslo), pak dvoufázové ověření TOTP; při prvním přihlášení se aplikace na ověřování spáruje přes QR kód |
| `/` | Přehled instancí se stavem zdraví, upozorněními a tickety; pracovní prostory založené v aplikaci, které admin ještě nespravuje, jde tlačítkem **Převzít** zapsat jako sdílenou aktivní instanci; upozornění na chybějící `CRON_SECRET` a `CONTROL_SHARED_APP_TOKEN` |

Bez `CRON_SECRET` odpovídají `/api/cron/*` 503, bez `CONTROL_SHARED_APP_TOKEN` přijímá intake jen tokeny dedikovaných instancí. Zbytek adminu funguje.

## Plánované úlohy

| Endpoint | Jak často | Co dělá |
| --- | --- | --- |
| `GET /api/cron/jobs` | každou minutu | Spustí čekající úlohy zakládání a změn instancí |
| `GET /api/cron/monitoring` | každých 5 minut | Kontrola dostupnosti, souhrny z instancí, vyhodnocení pravidel upozornění |

Obě volání potřebují hlavičku `Authorization: Bearer <CRON_SECRET>`.

## Úlohy (provisioning)

Každá změna instance je úloha v `control.provisioning_jobs` složená z kroků. Kroky jsou idempotentní, jejich stav se ukládá po každém kroku a úloha po chybě pokračuje tam, kde skončila. Přechodná chyba se zopakuje s rostoucím odstupem (30 s až 30 min, nejvýš 5 pokusů), trvalá chyba (`PermanentError`) úlohu hned ukončí. Na instanci běží vždy nejvýš jedna úloha.

| Úloha | Sdílená instance | Dedikovaná instance |
| --- | --- | --- |
| `create` | invite_owner → create_workspace → verify → activate → notify | prepare_secrets → create_supabase_project → wait_supabase_ready → apply_migrations → store_api_keys → deploy_app ✋ → oauth_redirects ✋ → stejné kroky jako sdílená |
| `sync` | Přenese název, časové pásmo a zemi do `public.workspaces` | stejně |
| `suspend` / `resume` / `archive` | Nastaví `public.workspaces.suspended_at` | stejně |
| `delete` | Smaže pracovní prostor | Smaže Supabase projekt, čeká na ruční odstranění hostingu ✋, smaže tajemství |
| `upgrade` | – | Migrace + čekání na nasazení cílové verze |

✋ = krok čeká na člověka. `deploy_app` pokračuje, jakmile admin vyplní hosting a doménu (`PATCH /api/instances/:id/deployment`) a aplikace odpoví na `https://<doména>/api/health`. Ostatní se potvrzují přes `POST /api/jobs/:id/confirm`.

Tajemství dedikovaných instancí (heslo DB, klíče Supabase, intake token) se ukládají do Supabase Vault v projektu adminu.

## API

Admin API přijímá session z cookies Supabase nebo `Authorization: Bearer <access token>`. Vyžaduje dvoufázové ověření (aal2) a záznam v `control.admin_users`. Role: `viewer` čte, `support` řeší tickety a upozornění, `owner` může vše. Každá změna se zapisuje do `control.audit_log`, který nejde upravit ani mazat.

| Metoda a cesta | Role | Použití |
| --- | --- | --- |
| `GET /api/me` | viewer | Přihlášený admin a jeho role |
| `GET /api/instances?status=&mode=&q=` | viewer | Přehled instancí se stavem zdraví |
| `POST /api/instances` | owner | Založit instanci (spustí úlohu `create`) |
| `GET /api/instances/:id` | viewer | Detail: nasazení, úlohy, alerty, napojené sítě, metriky 14 dní, kontroly dostupnosti, tickety |
| `PATCH /api/instances/:id` | owner | Název, plán, limity, feature flagy; změna názvu nebo pásma spustí `sync` |
| `POST /api/instances/:id/{suspend,resume,archive,delete,upgrade,retry}` | owner | Změna stavu přes úlohu, vždy s `reason`; `delete` navíc `confirm_slug` |
| `PATCH /api/instances/:id/deployment` | owner | Hosting, doména a health URL dedikované instance |
| `GET /api/instances/:id/deployment-env` | owner | Proměnné prostředí pro ruční nasazení dedikované instance (čtení se auditují) |
| `GET /api/jobs/:id` | viewer | Průběh úlohy po krocích |
| `POST /api/jobs/:id/confirm` | owner | Potvrdit ruční krok (`oauth_redirects`, `hosting_removed`) |
| `GET /api/alerts?status=&instance_id=` | viewer | Upozornění, výchozí otevřená a potvrzená |
| `POST /api/alerts/:id/ack` | support | Potvrdit upozornění |
| `POST /api/alerts/:id/ticket` | support | Založit ticket z upozornění |
| `GET /api/alert-rules`, `PATCH /api/alert-rules/:id` | viewer / owner | Pravidla upozornění a jejich prahy |
| `GET /api/tickets?status=&instance_id=&assignee_id=&priority=` | viewer | Inbox ticketů |
| `POST /api/tickets` | support | Ticket zapsaný adminem za klienta |
| `GET /api/tickets/:id`, `PATCH /api/tickets/:id` | viewer / support | Detail s konverzací; stav, priorita, typ, řešitel, GitHub issue |
| `POST /api/tickets/:id/messages` | support | Odpověď klientovi, s `internal: true` interní poznámka |

Intake API pro hlavní aplikaci (tlačítko „Nahlásit problém“) je popsané v [docs/instance-contract.md](docs/instance-contract.md).

## Stavy ticketu

`new` → `in_progress` ↔ `waiting_on_client` → `resolved` → `closed`. První veřejná odpověď admina přesune nový ticket do `in_progress` a zapíše `first_response_at`. Odpověď klienta na vyřešený nebo čekající ticket ho vrátí do `in_progress`, na uzavřený ticket klient odpovědět nemůže.

## Testy

```bash
npm test        # vitest, Postgres běží v paměti přes PGlite
npm run typecheck
npm run lint
```

Testy pouští migraci `control` nad stejným schématem `workspaces`, jaké definuje fáze 1 hlavní aplikace, a prochází zakládání obou typů instancí, opakování po chybě, tickety a monitoring.
