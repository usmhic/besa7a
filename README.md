<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.svg">
    <img src="brand/logo.svg" alt="Besa7a" height="64">
  </picture>
</h1>

**The gym partner that keeps it simple: today's workout and today's food, adjusted by your watch.**

_Besa7a_ (بصحّة, "with health") is what you say in Morocco to someone who has just eaten, or just
trained. The app does the same two things: it tells you what to do today and what to eat today. Your
watch's data changes both, and each change comes with one sentence that says why.

| Today                                  | Workout                               | Week                              | Arabic                                                       |
| -------------------------------------- | ------------------------------------- | --------------------------------- | ------------------------------------------------------------ |
| ![Today's plan](docs/images/today.png) | ![A workout](docs/images/workout.png) | ![The week](docs/images/week.png) | ![Today, in Arabic, right to left](docs/images/today-ar.png) |

## What it does

- **One workout.** Full body, at home or at the gym, two to five days a week. No fixed weekdays: miss
  a day and you do the next one. Say "easy", "just right" or "too hard" and the next one follows.
- **A few meals.** Everyday Moroccan food, sized for you. Tap to tick, tap to swap, leave out what you
  don't eat. Fasting mode turns meals into ftour, dinner and suhoor.
- **Your watch adjusts both.** Sleep, resting pulse, heart rate variability, steps, energy and weight
  come from Apple Health or Health Connect, so any watch that shares with them works.
- **No sign-up.** Four short questions and you have a plan. Add an email later to keep it.
- **Works in a basement gym.** Without a connection, what you tick is kept and sent later.
- **English, French, Spanish and Arabic**, light and dark.

Besa7a gives general advice for healthy adults. It is not medical advice. [How it decides](docs/how-it-decides.md)
lists every rule.

## Try it

You need Docker.

```bash
docker compose up --build --wait     # then open http://localhost:4000
```

A browser cannot read a watch. For that, run the app on a phone: see the [guide](docs/guide.md#the-phone-app).

## What is inside

```
packages/core   The partner: rules for training, food and readiness, and all texts. Pure functions.
apps/api        Fastify and PostgreSQL. Stores days, answers with today's plan, serves the web app.
apps/mobile     One Expo app for iPhone, Android and the web.
brand/          Logos, drawn by scripts/brand.mjs
docs/           The guide, the rules, the brand, and the project page (docs/site)
```

- [Guide](docs/guide.md): develop, run on a phone, settings, API, put it on a server
- [How it decides](docs/how-it-decides.md): every rule, in plain words
- [Brand](docs/brand.md)
- [AGENTS.md](AGENTS.md): short version for AI assistants and people in a hurry

## Not built yet

- Resetting a forgotten password (there is no email sending)
- Pictures of the exercises
- Writing finished workouts back to Apple Health or Health Connect
- Reminders
- Pounds and feet
- Store releases

## Licence

[AGPL-3.0-or-later](LICENSE), or a [commercial licence](LICENSING.md). Contributions need the short
[contributor agreement](CLA.md). Please report security problems [privately](SECURITY.md).
