// How many people can one server help? Everyone opens the app, ticks a meal and looks at their week.
//   API_URL=http://localhost:4000 PEOPLE=200 SECONDS=20 node scripts/load.mjs
// Only for a server of your own, started with AUTH_RATE_LIMIT and RATE_LIMIT set to 1000000. It creates
// accounts and deletes them again.
import { performance } from 'node:perf_hooks';

const urls = (process.env.API_URL ?? 'http://localhost:4000').split(',');
const people = Number(process.env.PEOPLE ?? 200);
const seconds = Number(process.env.SECONDS ?? 20);
const date = new Date().toISOString().slice(0, 10);
const profile = {
  goal: 'fit',
  sex: 'other',
  birthYear: 1990,
  heightCm: 170,
  weightKg: 70,
  daysPerWeek: 3,
  place: 'gym',
  level: 'new',
};

const times = {};
const failures = {};
async function call(token, method, path, body) {
  const start = performance.now();
  // Like a load balancer: every request may reach another copy.
  const url = urls[Math.floor(Math.random() * urls.length)];
  const response = await fetch(url + path, {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  const name = `${method} ${path.replace(/\?.*|\/\d.*/, '')}`;
  if (response.ok) (times[name] ??= []).push(performance.now() - start);
  else failures[`${name} ${response.status}`] = (failures[`${name} ${response.status}`] ?? 0) + 1;
  return data;
}

const tokens = [];
for (let i = 0; i < people; i += 20) {
  await Promise.all(
    Array.from({ length: Math.min(20, people - i) }, async () => {
      const token = (await call(null, 'POST', '/v1/accounts'))?.token;
      if (!token) return;
      tokens.push(token);
      await call(token, 'PUT', '/v1/me/profile', profile);
      // A month of health data, so plans are made from a real history.
      const days = Array.from({ length: 30 }, (_, ago) => ({
        date: new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10),
        sleepMinutes: 420,
        restingHr: 60,
        steps: 7000,
        activeKcal: 400,
        weightKg: 70,
      }));
      await call(token, 'PUT', '/v1/health', { days });
    }),
  );
}
if (tokens.length < people) {
  console.error(
    'The server limits new accounts. The first lines of this script say how to start it.',
  );
}

for (const name of Object.keys(times)) delete times[name];
const end = Date.now() + seconds * 1000;
await Promise.all(
  tokens.map(async (token) => {
    while (Date.now() < end) {
      await call(token, 'GET', `/v1/today?date=${date}`);
      await call(token, 'PATCH', `/v1/days/${date}`, {
        meals: { lunch: { eaten: Math.random() < 0.5 } },
      });
      await call(token, 'GET', `/v1/week?date=${date}`);
    }
  }),
);

const at = (list, share) => Math.round(list[Math.floor((list.length - 1) * share)]);
let total = 0;
for (const [name, list] of Object.entries(times)) {
  list.sort((a, b) => a - b);
  total += list.length;
  console.log(
    `${name.padEnd(18)} half within ${at(list, 0.5)} ms, 95 % within ${at(list, 0.95)} ms`,
  );
}
console.log(`${Math.round(total / seconds)} answers a second for ${tokens.length} people at once`);
await Promise.all(tokens.map((token) => call(token, 'DELETE', '/v1/me')));
if (Object.keys(failures).length > 0) {
  console.error('Failed:', failures);
  process.exitCode = 1;
}
