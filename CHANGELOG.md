# Changelog

## Unreleased

- An admin panel at `/admin`, on the web only, in the four languages: figures of the last 30 days, people to help, messages
  for everyone, dishes to take out of the plans, and a log of who did what. It never shows what someone eats, weighs or
  feels. `docs/guide.md` says how to make the first admin.
- The app shows messages from the people who run it on top of the first page, until someone closes them.
- Made for every screen: two columns on tablets, iPads and phones on their side, and nothing cut off on small phones.
- Signing in with the keyboard alone: its keys lead from the email to the password and then sign in, and the keyboard no
  longer covers the field someone types in.
- The logo adapts to the phone: dark and tinted iPhone icons, a splash screen for the dark, and the logo in Latin or
  Arabic script when the app introduces itself. The phone's own controls, alerts and text cursors use Besa7a's colours.
  In the dark, what slides over a page is a shade lighter than the page, so its edge shows.
- Android's back button goes one step back while the app introduces itself, instead of closing it.
- `deploy/` puts Besa7a on a server behind HTTPS with one command. **Phone apps built for people now refuse an address
  without `https://`**, and keep their key for that phone only.
- Choosing Arabic in the app turns all of it around: titles, headers and the tab bar too.
- Buttons side by side stay equally wide when one of them shows a problem. In English, "Something else" is now "Swap".
- Health conditions: type 2 diabetes, high blood pressure, high cholesterol, fatty liver, worn knees and low iron. Meals
  and training adapt, safety advice comes first, and every rule has its source in `docs/health.md`.
- The phone's own controls everywhere: tab bar, headers, sheets, forms, buttons and alerts, with SwiftUI on iPhone and
  Material 3 on Android.
- A workout shows one exercise at a time, with a timer, a rest between rounds, and a screen that stays on.
- Tap a meal for a big picture and all the other dishes it could be, each with its own portion.
- The API can run in several copies. Sign-in limits hold across them, and other limits count per person (`RATE_LIMIT`),
  not per address.
- Every exercise is shown in 3D: a person who does the movement, with the working muscles lit up. Every dish is
  shown as a full plate.
- While fasting, the workout now comes before dinner, one or two hours after ftour.
- A full website, with real screens and a demo that runs the app's own rules.
- First version: what to do now, workouts and meals; favourite sports; levels, week and weight;
  Apple Health, Health Connect and a key for any other app;
  fasting mode; offline ticks; English, French, Spanish and Arabic; iPhone, Android and web.
