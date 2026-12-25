// Walks through the web app like a person and keeps the README's pictures: `pnpm screenshots`.
// Needs a running, seeded copy. APP_URL and SEED_DEMO_PASSWORD say which one.
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.env.APP_URL ?? 'http://localhost:4000';
const out = process.env.OUT ?? 'docs/images';
const password = process.env.SEED_DEMO_PASSWORD;
if (!password) throw new Error('Set SEED_DEMO_PASSWORD to the demo account’s password.');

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

// Someone new: no account, four short questions, a plan.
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
await fresh.getByRole('checkbox', { name: 'Football' }).click();
await shoot(fresh, 'training', 1000);
await fresh.getByRole('button', { name: 'Next' }).click();
await fresh.getByRole('checkbox', { name: 'Nuts' }).click();
await shoot(fresh, 'food');
await fresh.getByRole('button', { name: 'Make my plan' }).click();
await fresh.getByText('Ready to go').waitFor();
await fresh.getByText('Now · Breakfast').waitFor();
await fresh.getByRole('button', { name: 'Eaten' }).click();
await fresh.getByText('Now · Move').waitFor();
await fresh.getByRole('button', { name: 'Start' }).click();
await shoot(fresh, 'workout', 1000);
await fresh.getByRole('button', { name: 'Round done' }).click();
await fresh.getByRole('button', { name: 'Finish' }).click();
await fresh.getByRole('button', { name: 'Just right' }).click();
await fresh.getByText('Besa7a! Well done.').waitFor();
await shoot(fresh, 'well-done');
await fresh.getByRole('button', { name: 'Close' }).click();
await fresh.getByRole('button', { name: 'Undo' }).waitFor();
await fresh.getByRole('checkbox', { name: /^Lunch/ }).click();
await fresh.getByRole('button', { name: 'Dinner: Something else' }).click();
await fresh.waitForTimeout(500);
await fresh.reload();
await fresh.getByRole('checkbox', { name: /^Lunch/, checked: true }).waitFor();
// No connection: a tap still counts, and is sent once the network is back.
await fresh.context().setOffline(true);
await fresh.getByRole('checkbox', { name: /^Snack/ }).click();
await fresh.getByText('No connection').waitFor();
await fresh.context().setOffline(false);
await fresh.getByRole('radio', { name: 'Great' }).click();
await fresh.getByText('No connection').waitFor({ state: 'detached' });
await fresh.reload();
await fresh.getByRole('checkbox', { name: /^Snack/, checked: true }).waitFor();
await fresh.getByRole('tab', { name: 'Me' }).click();
await fresh.getByRole('button', { name: 'Another app' }).click();
await fresh.getByRole('button', { name: 'Make a key' }).click();
await fresh.getByText('/v1/health').waitFor();
await fresh.getByRole('button', { name: 'Delete everything' }).click();
await fresh.getByRole('button', { name: 'Yes, delete' }).click();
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
await shoot(page, 'me', 1300);

const dark = await open('fr-FR', 13, { colorScheme: 'dark' });
await signIn(dark, ['J’ai déjà', 'E-mail', 'Mot de passe', 'Se connecter']);
await dark.getByText('Plus léger').waitFor();
await shoot(dark, 'today-fr-dark', 1640);

const arabic = await open('ar-MA', 10);
await signIn(arabic, ['لديّ حساب', 'البريد الإلكتروني', 'كلمة المرور', 'تسجيل الدخول']);
await arabic.getByText('خفّف اليوم').waitFor();
await shoot(arabic, 'today-ar', 1640);

await browser.close();
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('All screens work.');
