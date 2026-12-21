# Social Bridge

Plánování, schvalování, publikace a analytika příspěvků na sociálních sítích (Instagram, Facebook, LinkedIn, TikTok).
UI vychází 1:1 z Figma prototypu „Social Bridge — plánování a analytika sociálních sítí“.

## Stack

- Next.js 16 (App Router, Cache Components), React 19, TypeScript
- Tailwind CSS 4, design tokeny v `src/app/globals.css` (světlý i tmavý režim)
- Supabase (Postgres, Auth, Storage), migrace v `supabase/migrations`

## Lokální vývoj

```bash
npm install
cp .env.example .env.local      # doplň klíče ze `npx supabase start`
npx supabase start              # lokální Supabase (vyžaduje Docker)
npm run dev                     # http://localhost:3000/plan
```

`SOCIAL_CONNECTORS_MODE=sandbox` drží napojení sítí v testovacím režimu (testovací aplikace a mock konektory).

```bash
npm test                         # migrace, RLS, schvalování, worker a konektory (PGlite, bez Dockeru)
npm run worker                   # plánované publikování, metriky a obnova tokenů ve smyčce
```

Backend, konektory a worker popisuje [docs/backend.md](docs/backend.md).

## Struktura

| Cesta | Obsah |
| --- | --- |
| `src/app/(app)` | Stránky aplikace: Plán (`/plan`), Schvalování, Knihovna, Výsledky, Nastavení |
| `src/components/layout` | Hlavní navigace, přepínač režimu |
| `src/components/ui` | Sdílené prvky: tlačítka, štítky sítí a stavů, segmentový přepínač |
| `src/components/plan` | Lišta plánu a měsíční mřížka |
| `src/lib/supabase` | Klienti pro prohlížeč, server a service roli, typy databáze |
| `src/lib/data` | Datové funkce pro obrazovky (plán, detail příspěvku, schvalování, profily, výsledky, média) |
| `src/lib/connectors` | Konektory sítí se společným rozhraním (Meta, TikTok, mock) a OAuth připojení profilů |
| `src/lib/worker` | Plánované publikování, import metrik a obnova tokenů |
| `src/app/api` | Health, připojení profilů, cron úlohy |
| `supabase/migrations` | Schéma databáze (pracovní prostory, obsah, schvalování, publikace, metriky, úložiště médií) |
| `admin/` | Samostatná administrace instancí (vlastní aplikace) |

## Design

Barvy, rozměry a ikony se přebírají přímo z Figmy. Každá obrazovka se kontroluje proti screenshotu z prototypu v rozlišení 1440 × 960 ve světlém i tmavém režimu.
