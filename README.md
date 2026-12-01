# TerminRadar

Aplikacja webowa do monitorowania wolnych terminów egzaminów na prawo jazdy (teoria i praktyka) w ośrodkach WORD. Użytkownik ustawia obserwację (ośrodki, kategoria, typ egzaminu, daty, dni, godziny), a gdy pojawi się pasujący termin, dostaje e-mail i powiadomienie w aplikacji.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · Supabase (Auth + PostgreSQL z RLS) · React Hook Form + Zod · Resend · Vitest · Vercel

---

## Co działa

| Obszar | Zakres |
| ------ | ------ |
| Konto | rejestracja, logowanie hasłem i linkiem z e-maila, reset hasła, wylogowanie, zmiana hasła, usunięcie konta |
| Ochrona | middleware (niezalogowani → `/login`), RLS na wszystkich tabelach, uprawnienia kolumnowe |
| Obserwacje | lista, dodawanie, edycja, pauza/wznowienie, usuwanie, „Sprawdź teraz”; wybór wielu WORD z wyszukiwarką (działa bez polskich znaków) |
| Terminy | historia znalezionych terminów: nadchodzące / cała historia, filtry, stronicowanie, usuwanie, link do portalu zapisów |
| Powiadomienia | dzwonek z licznikiem, strona powiadomień, oznaczanie jako przeczytane, zbiorczy e-mail (Resend), wyłączanie e-maili w ustawieniach |
| Sprawdzanie | silnik `lib/slots` + endpoint `/api/check-slots` (zabezpieczony `CRON_SECRET`), źródło testowe `mock` |
| UX | mobile-first (dolny pasek nawigacji na telefonie), jasny/ciemny motyw, stany ładowania, puste i błędów, język polski |

**Do zrobienia przed startem produkcyjnym:** podłączenie prawdziwego źródła terminów — patrz [Źródło terminów](#źródło-terminów).

---

## Uruchomienie lokalne

Wymagania: Node.js 20.9+ i darmowe konto na [supabase.com](https://supabase.com).

### 1. Projekt Supabase

1. Utwórz projekt (region najlepiej `eu-central-1` — Frankfurt).
2. **Baza:** SQL Editor → wklej całą zawartość `supabase/migrations/20261130000000_init.sql` → **Run**.
3. **Adresy:** Authentication → URL Configuration:
   - *Site URL:* `http://localhost:3000` (po wdrożeniu — adres produkcyjny)
   - *Redirect URLs:* `http://localhost:3000/**`, a po wdrożeniu także `https://twoja-domena.pl/**`
4. **E-mail:** Authentication → Sign In / Providers → Email — włączone, „Confirm email” zalecamy zostawić włączone.
5. **Szablony po polsku (zalecane):** Authentication → Email Templates — wklej pliki z `supabase/email-templates/` (temat jest w komentarzu na górze każdego pliku). Linki z tych szablonów działają na dowolnym urządzeniu.

> **Limit e-maili:** wbudowana poczta Supabase ma bardzo niski limit (kilka wiadomości na godzinę) i nadaje się tylko do testów. Przed startem podepnij własny SMTP: Project Settings → Authentication → SMTP Settings. Resend udostępnia SMTP (`smtp.resend.com`), więc jedno konto obsłuży e-maile logowania i powiadomienia.

### 2. Zmienne środowiskowe

```bash
cp .env.example .env.local
```

Uzupełnij klucze z Supabase (Project Settings → API Keys). Klucz `service_role`/`secret` **nigdy** nie może mieć prefiksu `NEXT_PUBLIC_`. Bez `RESEND_API_KEY` aplikacja działa — powiadomienia trafiają wtedy tylko do aplikacji.

### 3. Start

```bash
npm install
npm run dev
```

Otwórz http://localhost:3000, załóż konto, dodaj obserwację i kliknij **Sprawdź teraz**. Lokalnie działa źródło testowe (`SLOT_PROVIDER=mock`), więc zobaczysz przykładowe terminy oznaczone jako „Testowy”.

### Komendy

| Komenda | Opis |
| ------- | ---- |
| `npm run dev` | serwer deweloperski |
| `npm run build` | build produkcyjny |
| `npm test` | testy jednostkowe (Vitest) |
| `npm run check` | typy + lint + testy |
| `npm run db:types` | regeneracja `types/database.ts` z Supabase (wymaga Supabase CLI) |

---

## Sprawdzanie terminów

### Jak to działa

`lib/slots/check.ts` → `runSlotCheck()`:

1. pobiera aktywne obserwacje (klucz service role, najdawniej sprawdzane pierwsze),
2. odpytuje źródło **raz na (ośrodek, kategoria, typ egzaminu)** — wspólnie dla wszystkich obserwacji, maks. 4 zapytania równolegle,
3. filtruje terminy wg preferencji (`lib/slots/match.ts`; daty, dni i godziny liczone w strefie Europe/Warsaw),
4. zapisuje do `found_slots` — ten sam termin zapisuje się tylko raz (ograniczenie UNIQUE),
5. tworzy powiadomienia i wysyła jeden zbiorczy e-mail na użytkownika (`lib/notifications/notify.ts`). Nieudane powiadomienia ponawia przy następnym przebiegu.

Wywołują go: przycisk **Sprawdź teraz** (jedna obserwacja, limit raz na 30 s) i endpoint `/api/check-slots` (wszystkie aktywne).

### Harmonogram

Endpoint wymaga nagłówka `Authorization: Bearer <CRON_SECRET>`:

```bash
curl -X POST https://twoja-domena.pl/api/check-slots -H "Authorization: Bearer $CRON_SECRET"
```

Opcje uruchamiania co kilka minut:

- **GitHub Actions** (darmowe) — skopiuj `deploy/github-actions-check-slots.yml` do `.github/workflows/check-slots.yml`, dodaj sekrety `APP_URL` i `CRON_SECRET` i odkomentuj `schedule`.
- **Vercel Cron** — dodaj `vercel.json` z `"crons": [{ "path": "/api/check-slots", "schedule": "*/5 * * * *" }]`. Vercel sam dołącza `CRON_SECRET`. Uwaga: na darmowym planie Hobby crony mogą działać tylko raz dziennie.
- **Supabase pg_cron + pg_net** — harmonogram po stronie bazy.

### Źródło terminów

`lib/slots/providers/` — wybór przez zmienną `SLOT_PROVIDER`:

| Wartość | Działanie | Domyślnie |
| ------- | --------- | --------- |
| `mock` | przykładowe terminy do testów (oznaczone „Testowy” w aplikacji i w e-mailu) | lokalnie |
| `none` | sprawdzanie wyłączone; użytkownik widzi o tym informację | produkcja |

Żeby podłączyć prawdziwe źródło, napisz klasę implementującą `SlotProvider` (`lib/slots/types.ts`) i dodaj ją w `getSlotProvider()`. W `lib/data/word-centers.ts` uzupełnij `externalId` ośrodków — zapisane obserwacje używają naszych stałych ID, więc integracja ich nie zmieni.

> Od 2026 r. zapisy na egzaminy przechodzą z Info-Car do portalu **info-kierowca.pl**, który wprowadza silne uwierzytelnianie przeciw automatom. Przed integracją sprawdź, czy portal udostępnia dane o terminach i czy jego regulamin pozwala na automatyczny dostęp.

---

## Wdrożenie na Vercel

1. Wypchnij repozytorium na GitHub i zaimportuj je w Vercel.
2. Settings → Environment Variables: zmienne z `.env.example` (`NEXT_PUBLIC_SITE_URL` = adres produkcyjny, `CRON_SECRET` = losowy ciąg z `openssl rand -hex 32`).
3. W Supabase zaktualizuj *Site URL* i *Redirect URLs*.
4. W Resend zweryfikuj domenę nadawcy (`EMAIL_FROM`).

---

## Struktura projektu

```
app/
  (auth)/                     logowanie, rejestracja, reset hasła + Server Actions
  (dashboard)/                część dla zalogowanych
    page.tsx                  pulpit (/)
    monitors/                 lista, new/, [id]/edit/, actions.ts
    slots/                    znalezione terminy
    notifications/            powiadomienia
    settings/                 ustawienia konta
  api/check-slots/route.ts    endpoint workera
  auth/callback/route.ts      cel linków z e-maili Supabase
components/
  ui/                         komponenty shadcn/ui
  auth/ brand/ layout/ monitors/ slots/ settings/ notifications/
lib/
  supabase/                   klienci: client, server, admin (service role), middleware
  slots/                      silnik sprawdzania: providers/, match.ts, check.ts
  notifications/ email/       powiadomienia i szablon e-maila
  validations/                schematy Zod (wspólne dla przeglądarki i serwera)
  data/word-centers.ts        lista ośrodków WORD
  constants/ utils/
types/database.ts             typy tabel
supabase/
  migrations/                 schemat bazy + RLS
  email-templates/            szablony e-maili Supabase po polsku
  tests/                      testy SQL (RLS, zachowania workera)
tests/                        testy jednostkowe (Vitest)
middleware.ts                 ochrona tras + odświeżanie sesji
deploy/                       gotowy harmonogram GitHub Actions dla workera
```

## Bezpieczeństwo

- **RLS na każdej tabeli** + uprawnienia kolumnowe: w profilu użytkownik zmienia tylko imię i zgodę na e-maile, w powiadomieniu tylko `is_read`, a `last_checked_at` obserwacji ustawia wyłącznie worker.
- **`found_slots` i `notifications` zapisuje tylko serwer** (`lib/supabase/admin.ts`, import `server-only` — build nie przejdzie, jeśli plik trafi do przeglądarki). „Sprawdź teraz” najpierw sprawdza własność obserwacji klientem użytkownika.
- **Sesja weryfikowana przez `getClaims()`** w middleware i na serwerze.
- **`/api/check-slots`** zamknięty bez `CRON_SECRET`; porównanie sekretu odporne na ataki czasowe.
- **Ochrona przed open redirect** (`next` przyjmuje tylko ścieżki wewnętrzne), escapowanie danych w e-mailach, limity: 10 obserwacji na konto, 20 ośrodków na obserwację.

## Testy

```bash
npm test                      # logika: strefy czasowe, dopasowanie terminów, walidacja, e-mail
```

Testy SQL (na czystym lokalnym PostgreSQL 15+):

```bash
psql -f supabase/tests/_supabase_stub.sql           # zaślepka schematu auth i ról Supabase
psql -f supabase/migrations/20261130000000_init.sql
psql -f supabase/tests/rls_smoke_test.sql           # izolacja danych między użytkownikami
psql -f supabase/tests/worker_smoke_test.sql        # zapis bez duplikatów, updated_at, kaskady
```
