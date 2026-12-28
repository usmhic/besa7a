# Brand

<img src="../brand/logo.svg" alt="Besa7a" height="56"> &nbsp;&nbsp; <img src="../brand/logo-ar.svg" alt="بصحّة" height="56">

**The mark** is the 7 of besa7a, which stands for the letter ح. Its top bar is a dumbbell, and the disc
behind it is a plate, for the gym and for the table.

| Colour    | Value     | Use                                                                 |
| --------- | --------- | ------------------------------------------------------------------- |
| Aubergine | `#3d1152` | The main colour: buttons, the readiness card, the app icon          |
| Lime      | `#d3f34b` | What is done, and what matters most. Only under or on dark colours. |
| Ink       | `#210a2e` | Text                                                                |
| Paper     | `#fbf9f4` | Background                                                          |
| Night     | `#150819` | Background in the dark                                              |

**On phones** the logo adapts: a night tile for the iPhone's dark icons, a black and white one for its tinted icons, the
single-colour 7 for Android's themed icons, and a splash screen for light and dark. In the app, the welcome and
sign-in screens show the logo in the script people read. The phone's own alerts and text cursors get aubergine or lime
from `apps/mobile/plugins/brand-tint.js`.

**Type** is [Readex Pro](https://fonts.google.com/specimen/Readex+Pro) (OFL), one family for Latin and Arabic.

**Pictures** are our own 3D renders, never stock ([how they are made](../scripts/pictures/README.md)). Exercises: a
man or a woman in plain sportswear, with only the working muscles in lime, always on aubergine. Food: whole plates in
their real colours, with nothing on them that the dish does not have.

**Voice.** Short, warm, never strict. One thing at a time: say what to do, then why. No guilt, no streaks to lose, no comments on
bodies. "Besa7a!" is for when something is done.

In text, write **Besa7a**, or **بصحّة** in Arabic. The logo is lowercase. `pnpm brand` redraws every file in
`brand/` and the app icons; the app's colours are in `apps/mobile/src/ui/theme.ts`.
