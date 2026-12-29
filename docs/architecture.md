# Architecture

One set of rules, one server, one app. Each part can grow without the others noticing.

```text
 iPhone            Android              Browser                     Browser, admins only
 SwiftUI           Jetpack Compose      React Native Web            React
     \                 |                  /                             |
      apps/mobile: screens, one state class, an outbox             apps/admin
                       |  HTTPS, JSON                                   |
                       +------------------------------------------------+
                       |
        load balancer (when there is more than one copy)
              /        |        \
          apps/api  apps/api  apps/api     keep nothing in memory
              \        |        /
                  PostgreSQL

 packages/core: every decision and every text, used by the API, the app and the website
```

## The app

- **Native controls.** The tab bar, headers, sheets, forms, buttons, choices and alerts are the phone's own:
  SwiftUI on iPhone, Material 3 on Android. `src/native/` has one small interface (`types.ts`) and one file per
  platform: `.ios.tsx`, `.android.tsx`, and a plain one for browsers. Screens never ask which phone they are on.
- **What is ours** is what no phone has: the exercise pictures, the plates, the card that says what now.
- **State** is one class without React or a phone in it, `src/state/partner.ts`. It shows a change at once, keeps it
  in an outbox, and sends it in order when there is a connection. Its tests break the network on purpose.
- **Direction and colour.** Arabic is set by the app, not by the phone, so every native control is told its direction.
  Android's controls are also told our colours: they would take those of the wallpaper.
- **Any screen.** `src/domain/layout.ts` decides, from the window's size alone: one column on phones, two on tablets and
  on a phone on its side. Screens put their cards in `Columns` and do not measure anything.
- **Only https.** `src/api/address.ts` refuses any other address in an app built for people. The token is in the phone's
  keychain, for that phone only.

`app/` has one file per screen. `src/` has layers, and a test checks that each only uses the ones below it:

```text
parts            pieces of screens that know about training and food: today/, session/, forms, pictures
ui, native       buttons, cards, pages, logo; the phone's own controls
state            the store for React, and the state and outbox without it
api              every call to the server, and its address
device, health   storage, vibration, screen; one health reader per platform
domain           pure functions: layout, numbers, dates, meals
```

## The admin panel

`apps/admin` is a second, small web app: React and Vite, no other library. It is not part of the phone app, so nothing of it
reaches people's phones. `pages/` has one file per page, `parts/` and `ui/` what they share, `state/` the language, the
session and the address, `api.ts` every call. Dishes, goals and sports come from `packages/core`, like in the app; the words that only
admins read are in `src/texts/`. `packages/core/src/admin.ts` has the types that the panel and the API share.

- **Its own door.** An admin session opens `/v1/admin` and nothing else, and ends after 12 hours. The app's session does
  not open the panel. The server asks each time whether someone is still an admin.
- **Totals only.** Its queries are apart, in `src/admin-store.ts`. They add up `days` and never return the rows of one person.
  Groups of fewer than five people are not counted out.
- **Every change leaves a line** in the log, in the same transaction, or does not happen.
- **Nothing from elsewhere.** The pages come with a policy that only lets them load their own files.

## The server

- **Any number of copies.** Sessions, plans and sign-in limits are in PostgreSQL. Database changes run at start,
  under a lock, so copies can start together. Stopping one lets it finish what it is answering.
- **A plan is computed, never stored.** `GET /v1/today` reads a person's own rows by primary key and runs pure
  functions on them. There is no cache to go stale and nothing to rebuild when a rule changes.
- **Limits count per person**, because a mobile network puts thousands of phones behind one address. Sign-ins and new
  accounts count per address.
- Routes are in `src/routes/`, every query of the app is in `src/store.ts`, and each query takes the account.

## How far it goes

`scripts/load.mjs` lets many people open the app, tick a meal and look at their week, without a pause. On one
4-core machine that ran the API, PostgreSQL and the test itself, 100 people at once got about 2,200 answers a second from
one copy, 95 % of them within 85 ms. Two copies on the same machine gave about 2,500: the machine was full. This is a
measure of the code, not a promise about a server; run it on yours.

When it gets busy, in this order:

1. Run more copies of the API. Keep `DATABASE_POOL` × copies below PostgreSQL's `max_connections`.
2. Give PostgreSQL a bigger machine, or a connection pooler such as PgBouncer.
3. Split `days` by account. Every query already names the account, so the code does not change.

## Tests

| What                                   | Where                                                                         |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| The rules                              | `packages/core`, on every push                                                |
| The API, against a real PostgreSQL     | `apps/api`, on every push                                                     |
| The app's state and its outbox         | `apps/mobile`, on every push                                                  |
| The admin panel's texts and figures    | `apps/admin`, on every push                                                   |
| Every screen in a browser, 4 languages | `pnpm screenshots`, on every push, the admin panel included                   |
| The real apps on an iPhone and Android | `apps/mobile/walkthrough`, on simulators, when the app changes (`native.yml`) |
