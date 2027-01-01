# Guide

## Develop

Node 22, pnpm 10 (`corepack enable`) and Docker.

```bash
pnpm install
pnpm db:up
cp apps/api/.env.example apps/api/.env && cp apps/mobile/.env.example apps/mobile/.env
pnpm dev:api        # http://localhost:4000, creates its tables by itself
pnpm dev:app        # then press w for the web app at http://localhost:8081
```

`pnpm --filter @besa7a/api seed` creates `demo@besa7a.test`, five weeks in, an admin, `admin@besa7a.test`, and a crowd of
made-up people for the admin's figures. It prints the password of the first two.

`pnpm dev:admin` runs the admin panel at http://localhost:5174/admin/, with the API above.

## The phone app

Expo Go cannot read health data, so build the app itself, with Xcode or Android Studio installed:

```bash
cd apps/mobile
# In .env, set EXPO_PUBLIC_API_URL to your computer's address, such as http://192.168.1.20:4000
pnpm ios --device        # needs an Apple developer account for the HealthKit permission
pnpm android --device
```

An app that you give to others only accepts an `https://` address. While you develop, it may also use your
computer's address on your network.

Then open **Me → Health apps**. Simulators have no data: add some by hand in the Health or Health Connect app.

Two store rules to plan for: Google Play asks for a declaration for each Health Connect permission, and
both stores want a public privacy policy.

### An Android app to install

On GitHub, **Actions → Native apps → Run workflow**, with the `https://` address of your server. The run's artifacts then have
`besa7a-android`, an APK for phones. It is signed with a test key: good for trying, not for Google Play.

## Health apps

Besa7a reads daily totals from the phone's shared health store, whatever app or watch wrote them:

- **iPhone:** Apple Health.
- **Android:** Health Connect. Switch sharing on inside the other app first, such as Garmin Connect, Fitbit
  or Samsung Health. What each app shares is up to that app.

**Anything else** that can send a web request works too, such as an iPhone Shortcut, Tasker or a script. Make a
key in **Me → Health apps → Another app**, then send any of these numbers, once a day or as often as you like:

```bash
curl -X PUT https://your-server/v1/health \
  -H "Authorization: Bearer $BESA7A_KEY" -H "Content-Type: application/json" \
  -d '{"days":[{"date":"2026-01-31","sleepMinutes":430,"restingHr":58,"hrvMs":52,"steps":8200,"activeKcal":420,"sportMinutes":45,"weightKg":71.5}]}'
```

The key can only add numbers. Making a new one ends the old one.

## The admin panel

It is at `/admin` on your server, in the same four languages, and only on the web: the phone app has none of it.
Make the first admin from the command line. It prints a password for an account that is new:

```bash
pnpm --filter @besa7a/api run admin you@example.com                      # while developing
docker compose exec app node --import tsx src/admin.ts you@example.com   # in Docker
```

`--new-password` at the end gives a new one and signs that account out everywhere: for an admin who forgot theirs, or an
account that someone else opened with your email. After that, admins make other admins in the panel.

| Page     | What it is for                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| Overview | How many people, how many come back, how workouts felt, what people want                                     |
| People   | Find someone by email who asked for help: sign them out of a lost phone, delete their account, make an admin |
| Messages | One text, in up to four languages, on top of everyone's first page until they close it                       |
| Dishes   | Take a dish out of every plan, and put it back. The last one that suits everyone stays                       |
| Activity | Who did what, for a year                                                                                     |

**What an admin cannot see.** The panel never shows what someone eats, weighs or feels, nor their answers. Figures are
totals, and a group of fewer than five people shows as "fewer than 5". Health conditions are not counted at all. When
an account is deleted, the log does not say whose it was. This is about the panel: whoever runs the server has the database.

An admin signs in with a session of its own. It ends with the browser's tab, or after 12 hours, and does not open that person's
plan. The session of the app, which stays on a phone, does not open the panel.

## Settings

| Variable              | Default | What it does                                                                                     |
| --------------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`        | none    | PostgreSQL address. The only one you must set.                                                   |
| `PORT`, `HOST`        | 4000    | Where the API listens                                                                            |
| `WEB_DIR`             | empty   | Folder of the built web app to serve, with the admin panel in `admin/`. Set in the Docker image. |
| `CORS_ORIGINS`        | empty   | Other websites allowed to call the API, comma separated                                          |
| `AUTH_RATE_LIMIT`     | 10      | New accounts and sign-ins per address per minute                                                 |
| `RATE_LIMIT`          | 300     | Requests per person per minute, on each copy of the API                                          |
| `DATABASE_POOL`       | 10      | Database connections per copy of the API                                                         |
| `TRUST_PROXY`         | false   | `true` behind a reverse proxy, so limits see the real address                                    |
| `EXPO_PUBLIC_API_URL` | none    | Built into the app: the `https://` address of the API. Empty for the web app in Docker           |

## Website

`pnpm site` builds the website from `docs/site` into `docs/site/dist`: texts in `texts.json`, screens in
`shots/` (`pnpm screenshots` retakes them), and a demo that runs the real rules. A push to `main` publishes it on
GitHub Pages; in the repository settings, **Pages → Source** must be **GitHub Actions**.

## Put it on a server

The phone apps need an `https://` address. `deploy/` has all of it: PostgreSQL, Besa7a, and
[Caddy](https://caddyserver.com), which gets the certificate and renews it. You need a server with Docker, its ports 80
and 443 open, and a name, such as `besa7a.example.com`, that points to it.

```bash
printf 'HOST_NAME=besa7a.example.com\nDATABASE_PASSWORD=%s\n' "$(openssl rand -hex 24)" > deploy/.env
docker compose --project-directory deploy up --build --detach
curl https://besa7a.example.com/healthz     # {"ok":true}
```

Then build the phone apps with `EXPO_PUBLIC_API_URL=https://besa7a.example.com`. Only Caddy can be reached from outside.
The app itself keeps its key in the phone's keychain, for that phone only.

**Another way to run it:** build the `Dockerfile`, give it `DATABASE_URL` with a password and `TRUST_PROXY=true`, and put
your own HTTPS in front.

**Back it up,** every day, and keep a copy off the server:

```bash
docker compose --project-directory deploy exec -T db pg_dump -U besa7a -Fc besa7a > besa7a-$(date +%F).dump
```

To put a backup back, stop the app, restore, and start it again:

```bash
docker compose --project-directory deploy stop app
docker compose --project-directory deploy exec -T db pg_restore -U besa7a -d besa7a --clean --if-exists < besa7a-2026-12-17.dump
docker compose --project-directory deploy start app
```

**Update it:** read the [changelog](../CHANGELOG.md), make a backup, then get the new code and start it again. The app
updates its tables by itself before it answers.

```bash
git pull
docker compose --project-directory deploy up --build --detach
curl https://besa7a.example.com/healthz
```

Nothing updates a server by itself. A push to `main` only publishes the website, when `docs/site` or what it shows
changed, and tries the phone app on both systems, when the app changed.

One container is enough to start; run more behind a load balancer when you need them. [How far it
goes](architecture.md#how-far-it-goes).

## API

Send `Authorization: Bearer <token>`. Errors are `{ "error": "code" }`.

| Call                                    | What it does                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------- |
| `POST /v1/accounts`                     | A new, nameless account: `{ token }`                                            |
| `POST /v1/sessions`                     | Sign in with `{ email, password }`: `{ token }`                                 |
| `DELETE /v1/sessions/current`           | Sign out                                                                        |
| `GET /v1/me`                            | Profile, email, date of the latest watch data, message for everyone             |
| `PUT /v1/me/profile`                    | Save the answers behind the plan                                                |
| `PUT /v1/me/login`                      | Add an email and password                                                       |
| `POST /v1/me/health-key`                | A key that can only call `PUT /v1/health`: `{ token }`                          |
| `GET /v1/me/export`, `DELETE /v1/me`    | Everything stored; delete everything                                            |
| `GET /v1/today?date=`, `/v1/week?date=` | The plan for a day; the seven days up to it                                     |
| `PATCH /v1/days/:date`                  | Tick or change `feel`, `workout`, `meals`, `sleepMinutes`, `weightKg`; new plan |
| `PUT /v1/health`                        | Daily totals from any app, up to 31 days                                        |
| `/v1/admin/…`                           | What the admin panel uses: `apps/api/src/routes/admin.ts`                       |
| `GET /healthz`                          | Is it up?                                                                       |
