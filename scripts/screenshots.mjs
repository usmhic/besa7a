// Walks through the web app like a person and keeps the README's pictures: `pnpm screenshots`.
// Needs a running, seeded copy. APP_URL and SEED_DEMO_PASSWORD say which one.
import { TEXTS } from '../apps/admin/src/texts/index.ts';
import { LOCALE_NAMES, MESSAGES } from '../packages/core/src/index.ts';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.env.APP_URL ?? 'http://localhost:4000';
const out = process.env.OUT ?? 'docs/images';
const siteOut = process.env.SITE_OUT ?? 'docs/site/shots';
const password = process.env.SEED_DEMO_PASSWORD;
if (!password) throw new Error('Set SEED_DEMO_PASSWORD to the demo account’s password.');

const TAGS = { en: 'en-GB', fr: 'fr-FR', es: 'es-ES', ar: 'ar-MA' };
const browser = await chromium.launch();
const problems = [];

/** The hour is fixed, because the app's advice follows the clock. */
async function open(locale, hour, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale,
    timezoneId: 'UTC',
    ...options,
  });
  // Everything is local: what is not there after six seconds will not come.
  context.setDefaultTimeout(6000);
  await context.clock.setFixedTime(new Date().setUTCHours(hour, 30));
  const page = await context.newPage();
  page.on('pageerror', (error) => problems.push(`${locale}: ${error.message}`));
  page.on('console', (message) => {
    const planned = message.text().includes('ERR_INTERNET_DISCONNECTED');
    if (message.type() === 'error' && !planned) problems.push(`${locale}: ${message.text()}`);
  });
  await page.goto(url);
  return page;
}
async function signIn(page, [have, email, secret, go]) {
  await page.getByRole('button', { name: have }).click();
  await page.getByLabel(email).fill('demo@besa7a.test');
  await page.getByLabel(secret).fill(password);
  await page.getByRole('button', { name: go }).click();
}
/** The app scrolls inside itself, so a tall window shows a whole screen. */
async function shoot(page, name, height = 844) {
  await page.setViewportSize({ width: 390, height });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${name}.png` });
}

/** Opens a page of the app at an hour, scrolled to a text when there is one. */
async function visit(page, path, hour, text) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.context().clock.setFixedTime(new Date().setUTCHours(hour, 30));
  await page.goto(url + path);
  await page.waitForLoadState('networkidle');
  if (!text) return;
  const target = page.getByText(text, { exact: true }).first();
  await target.evaluate((element) => element.scrollIntoView({ block: 'start' }));
}
async function siteShot(page, locale, name) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  const file = `${siteOut}/${locale}/${name}.webp`;
  await mkdir(`${siteOut}/${locale}`, { recursive: true });
  await sharp(await page.screenshot())
    .webp({ quality: 82 })
    .toFile(file);
}
/** The website's tablet: the first page, in the dark. */
async function tabletShot(page, locale) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(400);
  await sharp(await page.screenshot())
    .resize(1600)
    .webp({ quality: 82 })
    .toFile(`${siteOut}/${locale}/tablet.webp`);
}
async function setFasting(page, fasting) {
  const token = await page.evaluate(() => localStorage.getItem('besa7a.token'));
  const headers = { authorization: `Bearer ${token}` };
  const { profile } = await (await page.request.get(`${url}/v1/me`, { headers })).json();
  const data = { ...profile, fasting };
  const reply = await page.request.put(`${url}/v1/me/profile`, { headers, data });
  if (!reply.ok()) throw new Error(`Could not change the plan: ${reply.status()}`);
}

// Someone new: no account, five short questions, a plan.
const fresh = await open('en-GB', 8);
await fresh.getByRole('button', { name: 'Start' }).waitFor();
await shoot(fresh, 'welcome');
await fresh.getByRole('button', { name: 'Start' }).click();
await fresh.getByRole('radio', { name: 'Build muscle' }).click();
await shoot(fresh, 'goal');
await fresh.getByRole('button', { name: 'Next' }).click();
await fresh.getByLabel('Year of birth').fill('1996');
await fresh.getByLabel('Height').fill('178');
await fresh.getByLabel('Weight').fill('71,5');
await shoot(fresh, 'body');
await fresh.getByRole('button', { name: 'Next' }).click();
await fresh.getByRole('switch', { name: 'Football' }).click();
await shoot(fresh, 'training', 1500);
await fresh.getByRole('button', { name: 'Next' }).click();
await fresh.getByRole('switch', { name: 'Type 2 diabetes' }).click();
await fresh.getByRole('switch', { name: 'High blood pressure' }).click();
await shoot(fresh, 'health', 1100);
await fresh.getByRole('button', { name: 'Next' }).click();
await fresh.getByRole('switch', { name: 'Nuts' }).click();
await shoot(fresh, 'food');
await fresh.getByRole('button', { name: 'Make my plan' }).click();
await fresh.getByText('Ready to go').waitFor();
await fresh.getByText('Now · Breakfast').waitFor();
await fresh.getByText('Your health').waitFor();
await fresh.getByText('Before you train, check your sugar.').waitFor();
await shoot(fresh, 'today-health', 1500);
await fresh.getByRole('button', { name: 'My guide' }).click();
await fresh.getByText('7 hours or more a night.').waitFor();
await shoot(fresh, 'guide', 1500);
await fresh.getByRole('button', { name: 'Back' }).click();
await fresh.getByRole('button', { name: 'Eaten' }).click();
await fresh.getByText('Now · Move').waitFor();
await fresh.getByRole('button', { name: 'Start' }).click();
await shoot(fresh, 'workout');
// One exercise at a time, with a rest between rounds. Leaving halfway asks first.
await fresh.getByRole('button', { name: 'Done' }).click();
fresh.once('dialog', (dialog) => dialog.dismiss());
await fresh.getByRole('button', { name: 'Close' }).click();
let rested = false;
for (let step = 0; step < 40; step++) {
  if (await fresh.getByText('How was it?').isVisible()) break;
  const skip = fresh.getByRole('button', { name: 'Skip' });
  if (await skip.isVisible()) {
    if (!rested) await shoot(fresh, 'rest');
    rested = true;
    await skip.click();
  } else {
    await fresh.getByRole('button', { name: /^(Done|Finish)$/ }).click();
  }
}
if (!rested) problems.push('en: a session of several rounds has no rest');
await fresh.getByRole('button', { name: 'Just right' }).click();
await fresh.getByText('Besa7a! Well done.').waitFor();
await shoot(fresh, 'well-done');
await fresh.getByRole('button', { name: 'Close' }).click();
await fresh.getByRole('button', { name: 'Undo' }).waitFor();
const ticks = fresh.getByRole('checkbox', { name: /^Eaten/ });
await ticks.nth(1).click();
// Another dinner, picked from the pictures.
await fresh.getByRole('button', { name: /^Dinner: / }).click();
await fresh.getByText('Or have').waitFor();
await shoot(fresh, 'meal');
const dish = fresh.getByRole('heading').filter({ visible: true }).first();
const dinner = await dish.textContent();
// After "Eaten" come the other dishes.
await fresh.getByRole('button').filter({ visible: true }).nth(1).click();
await fresh.waitForTimeout(300);
if ((await dish.textContent()) === dinner) {
  problems.push('en: picking another dish changed nothing');
}
await fresh.getByRole('button', { name: 'Close' }).click();
await fresh.waitForTimeout(500);
await fresh.reload();
await ticks
  .nth(1)
  .and(fresh.getByRole('checkbox', { checked: true }))
  .waitFor();
// No connection: a tap still counts, and is sent once the network is back.
await fresh.context().setOffline(true);
await ticks.nth(2).click();
await fresh.getByText('No connection').waitFor();
await fresh.context().setOffline(false);
await fresh.getByRole('radio', { name: 'Great' }).click();
await fresh.getByText('No connection').waitFor({ state: 'detached' });
await fresh.reload();
await ticks
  .nth(2)
  .and(fresh.getByRole('checkbox', { checked: true }))
  .waitFor();
await fresh.getByRole('tab', { name: 'Me' }).click();
await fresh.getByRole('button', { name: 'Another app' }).click();
await fresh.getByRole('button', { name: 'Make a key' }).click();
await fresh.getByText('/v1/health').waitFor();
await fresh.getByRole('button', { name: 'Back' }).click();
await fresh.getByRole('button', { name: 'Keep my plan' }).click();
await fresh.getByLabel('Password').waitFor();
await fresh.getByRole('button', { name: 'Close' }).click();
fresh.once('dialog', (dialog) => dialog.accept());
await fresh.getByRole('button', { name: 'Delete everything' }).click();
await fresh.getByRole('button', { name: 'Start' }).waitFor();

// Five weeks in, with a watch, after a short night.
const page = await open('en-GB', 10);
await signIn(page, ['I already have', 'Email', 'Password', 'Sign in']);
await page.getByText('Take it lighter').waitFor();
await shoot(page, 'today', 1640);
await page.getByRole('tab', { name: 'Shape' }).click();
await page.getByText('Last 7 days').waitFor();
await shoot(page, 'shape', 1060);
await page.getByRole('tab', { name: 'Me' }).click();
await shoot(page, 'me', 1900);

// The same person in each language: pictures for the website, plus two for the README.
for (const [locale, tag] of Object.entries(TAGS)) {
  const t = MESSAGES[locale];
  const app = await open(tag, 8);
  await signIn(app, [t.welcome.haveAccount, t.me.email, t.me.password, t.me.signIn]);
  await app.getByText(t.ready.light).waitFor();
  if (locale === 'ar') await shoot(app, 'today-ar', 1640);
  await siteShot(app, locale, 'now');
  await visit(app, '/', 13, t.eat.title);
  await siteShot(app, locale, 'eat');
  await visit(app, '/workout', 10);
  await siteShot(app, locale, 'workout');
  await visit(app, '/plan', 10, t.fields.place);
  await siteShot(app, locale, 'sports');
  await visit(app, '/week', 21);
  await siteShot(app, locale, 'shape');

  // Ramadan, in the dark, and back to how it was.
  await app.emulateMedia({ colorScheme: 'dark' });
  if (locale === 'fr') {
    await visit(app, '/', 13);
    await shoot(app, 'today-fr-dark', 1640);
  }
  await visit(app, '/', 13);
  await tabletShot(app, locale);
  await setFasting(app, true);
  await visit(app, '/', 19);
  await siteShot(app, locale, 'ramadan');
  await setFasting(app, false);
  await app.context().close();
}

// The admin panel, in each language: a message goes out to the app and comes back in.
for (const [locale, tag] of Object.entries(TAGS)) {
  const app = MESSAGES[locale];
  const t = TEXTS[locale];
  const panel = await open(tag, 10, { viewport: { width: 1280, height: 800 } });
  await panel.goto(`${url}/admin`);
  await panel.getByLabel(app.me.email).fill('admin@besa7a.test');
  await panel.getByLabel(app.me.password).fill(password);
  await panel.getByRole('button', { name: app.me.signIn }).click();
  await panel.getByText(t.overview.people).waitFor();
  // Away from the chart, or it reads out the day under the mouse.
  await panel.mouse.move(0, 0);
  const file = `${siteOut}/${locale}/admin.webp`;
  await sharp(await panel.screenshot())
    .resize(1600)
    .webp({ quality: 82 })
    .toFile(file);
  if (locale === 'en') await panel.screenshot({ path: `${out}/admin.png` });
  const visitSection = async (name) => {
    await panel.getByRole('link', { name: t.sections[name], exact: true }).click();
    await panel.getByRole('heading', { name: t.sections[name], level: 1 }).waitFor();
  };

  await visitSection('people');
  await panel.getByRole('searchbox').fill('demo@besa7a');
  await panel.getByText(t.people.found.replace('{n}', 1)).waitFor();
  await visitSection('dishes');
  const dish = panel.getByRole('switch', { name: app.dishes.loubia });
  await dish.click();
  await panel.getByText(t.dishes.off, { exact: true }).waitFor();
  await dish.click();
  await panel.getByText(t.dishes.off, { exact: true }).waitFor({ state: 'detached' });

  const news = `Besa7a ${locale}`;
  await visitSection('messages');
  await panel.getByRole('button', { name: t.messages.new }).click();
  await panel.getByLabel(LOCALE_NAMES[locale]).fill(news);
  await panel.getByRole('button', { name: t.messages.publish }).click();
  await panel.getByText(t.messages.shown).waitFor();
  const reader = await open(tag, 10);
  await signIn(reader, [app.welcome.haveAccount, app.me.email, app.me.password, app.me.signIn]);
  await reader.getByText(news).waitFor();
  await reader.getByRole('button', { name: app.common.gotIt }).click();
  await reader.getByText(news).waitFor({ state: 'detached' });
  await reader.context().close();
  // The newest is on top.
  await panel.getByRole('button', { name: t.messages.delete }).first().click();
  await panel.getByRole('button', { name: app.me.deleteConfirm }).click();
  await panel.getByRole('dialog').waitFor({ state: 'detached' });
  await visitSection('activity');
  await panel.getByText(news).first().waitFor();
  await panel.getByRole('button', { name: app.me.signOut }).click();
  await panel.getByRole('heading', { name: t.signIn.title }).waitFor();
  await panel.context().close();
}

await browser.close();
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('All screens work.');
