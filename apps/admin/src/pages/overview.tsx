import { EFFORTS, fill, GOALS, LEVELS, PLACES, SPORTS } from '@besa7a/core';
import { Bars } from '../parts/bars';
import { DaysChart } from '../parts/chart';
import { Waiting } from '../parts/error-text';
import { PageTitle } from '../parts/shell';
import { number, percent } from '../format';
import { useLanguage } from '../state/language';
import { useLoad } from '../state/session';

export function Overview() {
  const { t, app, locale } = useLanguage();
  const loaded = useLoad((api) => api.overview());
  const { data } = loaded;
  const words = t.overview;
  if (!data) {
    return (
      <>
        <PageTitle title={t.sections.overview} />
        <Waiting of={loaded} />
      </>
    );
  }
  const share = (part: number) =>
    fill(words.ofEveryone, { share: percent(part, data.people, locale) });
  const figures = [
    [words.people, data.people, fill(words.lately, { n: number(data.joined, locale) })],
    [words.activeWeek, data.activeWeek, share(data.activeWeek)],
    [words.withEmail, data.withEmail, share(data.withEmail)],
    [words.withHealthApp, data.withHealthApp, share(data.withHealthApp)],
  ] as const;
  return (
    <>
      <PageTitle title={t.sections.overview} about={words.privacy} />
      {data.people === 0 ? (
        <p className="card">
          {words.nobody} <bdi>{location.origin}</bdi>
        </p>
      ) : null}
      <dl className="figures">
        {figures.map(([label, value, note]) => (
          <div key={label} className="card">
            <dt>{label}</dt>
            <dd>{number(value, locale)}</dd>
            <dd className="quiet">{note}</dd>
          </div>
        ))}
      </dl>
      <DaysChart days={data.days} />
      <div className="pair">
        <section className="card">
          <h2>{words.efforts}</h2>
          <p className="quiet">{words.effortsAbout}</p>
          <Bars
            title={words.efforts}
            rows={EFFORTS.map((one) => ({ label: app.efforts[one], value: data.efforts[one] }))}
          />
        </section>
        <section className="card">
          <h2>{app.fields.goal}</h2>
          <Bars
            title={app.fields.goal}
            rows={GOALS.map((one) => ({ label: app.goals[one], value: data.goals[one] }))}
          />
        </section>
        <section className="card">
          <h2>{words.start}</h2>
          <Bars
            title={app.fields.place}
            rows={PLACES.map((one) => ({ label: app.places[one], value: data.places[one] }))}
          />
          <Bars
            title={app.fields.level}
            rows={LEVELS.map((one) => ({ label: app.levels[one], value: data.levels[one] }))}
          />
        </section>
        <section className="card">
          <h2>{words.sports}</h2>
          <Bars
            title={words.sports}
            rows={SPORTS.map((one) => ({ label: app.sports[one], value: data.sports[one] })).sort(
              (a, b) => (b.value ?? 1) - (a.value ?? 1),
            )}
          />
        </section>
      </div>
    </>
  );
}
