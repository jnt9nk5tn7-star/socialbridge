# Kontrakt mezi adminem a aplikací Social Bridge

Co admin backend od hlavní aplikace potřebuje. Platí stejně pro sdílený projekt i pro každou dedikovanou instanci, protože obě běží na stejném kódu a stejných migracích.

## 1. Pracovní prostory (hotovo ve fázi 1)

Admin zakládá instanci přes service roli přímo v databázi:

1. Najde uživatele v `auth.users` podle e-mailu vlastníka, jinak ho pozve přes Auth admin API (`inviteUserByEmail`, přesměrování na URL aplikace).
2. Vloží `public.workspaces (name, slug, time_zone, country_code, created_by)` s `created_by` = id vlastníka. Trigger `on_workspace_created` zapíše vlastníka do `public.workspace_members` s rolí `owner`.
3. Ověří, že členství s rolí `owner` existuje.

Slug instance je zároveň slug pracovního prostoru. Pokud slug už patří jinému prostoru, admin zakládání zastaví a nic nepřepíše.

## 2. Pozastavení instance (chybí)

Potřeba: sloupec `public.workspaces.suspended_at timestamptz null`.

- Admin ho nastavuje při pozastavení a archivaci instance a maže při obnovení.
- Aplikace u pozastaveného prostoru nepustí členy dovnitř (RLS nebo kontrola v middleware) a worker publikace v něm nic neodešle.

Dokud sloupec neexistuje, úlohy `suspend`, `resume` a `archive` skončí s chybou, která na to upozorní.

## 3. Souhrn pro monitoring (chybí)

Potřeba: funkce `public.control_workspace_snapshot(workspace_id uuid) returns jsonb`, volaná service rolí každých 5 minut. Dokud neexistuje, monitoring sleduje jen dostupnost.

```json
{
  "usage": {
    "users": 4,
    "active_users_7d": 3,
    "connected_profiles": 6,
    "posts_scheduled": 18,
    "storage_bytes": 52428800
  },
  "publishing": {
    "overdue": 0,
    "attempts_24h": 12,
    "failures_24h": 1
  },
  "connections": [
    {
      "network": "instagram",
      "profile_id": "17841400000000000",
      "profile_name": "@sever.outdoor",
      "token_expires_at": "2027-02-10T08:00:00Z",
      "last_publish_ok_at": "2026-12-19T10:00:00Z",
      "last_publish_error_at": null,
      "last_analytics_sync_at": "2026-12-19T06:00:00Z",
      "last_error": null
    }
  ]
}
```

- `overdue`: naplánované posty, které měly odejít a neodešly (práh si určí aplikace, např. 10 minut po termínu).
- Všechna pole jsou nepovinná, chybějící čísla se berou jako 0.
- Časy v ISO 8601 s časovou zónou, jak je vrací `to_jsonb(timestamptz)`.

## 4. Health endpoint (chybí)

`GET /api/health` bez přihlášení vrací `200` a `{ "status": "ok", "version": "<verze aplikace>" }`. Admin podle něj hlídá dostupnost a u dedikovaných instancí i verzi.

## 5. Intake ticketů („Nahlásit problém“)

Aplikace volá admin na serveru (nikdy z prohlížeče) s hlavičkou `Authorization: Bearer <token>`.

- Sdílená aplikace: token `CONTROL_SHARED_APP_TOKEN` a v těle nebo v query `workspace_id` pracovního prostoru uživatele. Admin si podle něj najde instanci (`control.instances.workspace_id`).
- Dedikovaná instance: vlastní token `CONTROL_INTAKE_TOKEN` z `GET /api/instances/:id/deployment-env`, `workspace_id` není potřeba.

| Metoda a cesta | Tělo / query | Odpověď |
| --- | --- | --- |
| `POST /api/intake/tickets` | `{ workspace_id?, type: "bug"\|"idea"\|"question", title, body, reporter: { user_id, email?, name? }, context: { url?, app_version?, user_agent?, screenshot_path? } }` | `201 { ticket }` |
| `GET /api/intake/tickets?workspace_id=&reporter_user_id=` | – | `{ tickets }` |
| `GET /api/intake/tickets/:id?workspace_id=` | – | `{ ticket, messages }` bez interních poznámek |
| `POST /api/intake/tickets/:id/messages` | `{ workspace_id?, body, author: { user_id, name? } }` | `201 { ticket, message_id }`, na uzavřený ticket `409` |

Klient vidí jen číslo, typ, stav, název a časy ticketu, nikdy řešitele, interní poznámky ani propojení s alerty. Které tickety ukázat kterému uživateli (všem členům prostoru, nebo jen autorovi), rozhoduje aplikace.
