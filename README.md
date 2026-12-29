<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.svg">
    <img src="brand/logo.svg" alt="Besa7a" height="64">
  </picture>
</h1>

**Get in shape without thinking about it.** Besa7a tells you what to train and what to eat, right now.

[Website](https://usmhic.github.io/besa7a/) · [Guide](docs/guide.md) · [Architecture](docs/architecture.md) · [How it decides](docs/how-it-decides.md) · [Licence](#licence)

_Besa7a_ (بصحّة, "with health") is what you say in Morocco to someone who has just eaten, or just
trained. The app does the same two things.

| Now                                                    | Workout                               | Shape                                    | Arabic                                                       |
| ------------------------------------------------------ | ------------------------------------- | ---------------------------------------- | ------------------------------------------------------------ |
| ![The next thing to do, on top](docs/images/today.png) | ![A workout](docs/images/workout.png) | ![Level and week](docs/images/shape.png) | ![Today, in Arabic, right to left](docs/images/today-ar.png) |

## What it does

- **It says what now.** Breakfast, workout, lunch: one thing at a time, on top of the screen.
- **One exercise at a time**, big enough to read with the phone on the floor, with a timer for planks and rests.
- **Feels at home on your phone.** Real iPhone and Android controls, not a website in a frame. Tablets get two columns.
- **Gym first.** Two to five full-body sessions a week, or at home. No fixed weekdays: miss a day and you
  do the next one. Say "easy", "just right" or "too hard" and the next one follows.
- **Every exercise and meal in pictures.** 3D movements that play on a tap, with the working muscles lit up, and a
  full plate for every dish.
- **Your sports in between.** Pick football, padel, swimming and others; they fill free days and count.
- **Food without counting.** Everyday Moroccan meals, sized for you. Tap a meal to see everything else it could be, leave out
  what you don't eat. Fasting mode turns meals into ftour, dinner and suhoor.
- **It looks after your health.** Type 2 diabetes, high blood pressure, high cholesterol, fatty liver, worn knees, low
  iron: meals and training adapt, with [every source written down](docs/health.md).
- **You see it grow.** Every session brings the next level closer. A week off takes nothing away.
- **It adjusts to your day.** After a short night the workout is lighter, and it says why. Tell it with one
  tap, or let a health app do it.
- **Any health app, if you want.** Apple Health and Health Connect, with every watch and app that shares with
  them. Anything else can [send its numbers with a key](docs/guide.md#health-apps).
- **A panel for those who run it**, on the web only: how many people come back, messages for everyone, dishes to take
  out, and a log of who did what. [It shows totals](docs/guide.md#the-admin-panel), never what someone eats, weighs or feels.
- **No sign-up**, works without a connection, in English, French, Spanish and Arabic, light and dark.

Besa7a gives general advice for adults. It does not replace a doctor or a medicine, and no doctor has reviewed its rules yet. [How it decides](docs/how-it-decides.md)
lists every rule.

## Try it

You need Docker.

```bash
docker compose up --build --wait     # then open http://localhost:4000
```

A browser cannot read Apple Health or Health Connect. For that, run the app on a phone: see the [guide](docs/guide.md#the-phone-app).

To open the admin panel at `http://localhost:4000/admin`, make yourself an admin; it prints your password:

```bash
docker compose exec app node --import tsx src/admin.ts you@example.com
```

![The admin panel: people, the last thirty days, how workouts felt](docs/images/admin.png)

## What is inside

```
packages/core   The partner: rules for training, food and readiness, and all texts. Pure functions.
apps/api        Fastify and PostgreSQL. Stores days, answers with today's plan, serves both web apps.
apps/mobile     One Expo app for iPhone, Android and the web.
apps/admin      The admin panel, a small React app on the web.
deploy/         For a server: Besa7a behind HTTPS
brand/          Logos, drawn by scripts/brand.mjs
docs/           The guide, the rules, the brand, and the project page (docs/site)
```

- [Guide](docs/guide.md): develop, run on a phone, settings, API, put it on a server
- [Architecture](docs/architecture.md): how it is built, and how far it goes
- [Health conditions](docs/health.md): what changes, and the medical sources
- [How it decides](docs/how-it-decides.md): every rule, in plain words
- [Brand](docs/brand.md)
- [AGENTS.md](AGENTS.md): short version for AI assistants and people in a hurry

## Not built yet

- Resetting a forgotten password (there is no email sending)
- Writing finished workouts back to Apple Health or Health Connect
- Reminders
- Pounds and feet
- Store releases

## Licence

Copyright © 2026 Oussama Hichou and contributors.

Besa7a is free software under the [AGPL-3.0-or-later](LICENSE): use it, change it, host it, and share your
changes under the same licence. To keep changes private, there is a [commercial licence](LICENSING.md).
The name and logo are not part of either. See [contributing](CONTRIBUTING.md) to help, and
[security](SECURITY.md) to report a problem privately.
