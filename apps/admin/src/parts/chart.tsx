import type { DayCount } from '@besa7a/core/admin';
import { useState } from 'react';
import { day, niceCeiling, number } from '../format';
import { useLanguage } from '../state/language';
import { Choice } from '../ui/choice';

type Series = 'active' | 'joined';

/** The last thirty days as columns. Pointing at a day reads it out, and the table has every number. */
export function DaysChart({ days }: { days: DayCount[] }) {
  const { t, locale } = useLanguage();
  const [series, setSeries] = useState<Series>('active');
  const [pointed, setPointed] = useState<DayCount | null>(null);
  const top = niceCeiling(Math.max(...days.map((one) => one[series])));

  return (
    <section className="card" aria-labelledby="days">
      <div className="card-title">
        <h2 id="days">{t.overview.days}</h2>
        <Choice
          label={t.overview.days}
          options={[
            { value: 'active', label: t.overview.active },
            { value: 'joined', label: t.overview.joined },
          ]}
          value={series}
          onChange={setSeries}
        />
      </div>
      <p className="read-out" aria-hidden="true">
        {pointed ? (
          <>
            <strong>{number(pointed[series], locale)}</strong> · {day(pointed.date, locale)}
          </>
        ) : null}
      </p>
      <div className="chart" aria-hidden="true" onPointerLeave={() => setPointed(null)}>
        <div className="scale">
          {[top, top / 2, 0].map((value) => (
            <span key={value}>{number(value, locale)}</span>
          ))}
        </div>
        <div className="columns">
          {days.map((one) => (
            <div
              key={one.date}
              className={pointed && pointed !== one ? 'column faded' : 'column'}
              onPointerEnter={() => setPointed(one)}
              onPointerDown={() => setPointed(one)}
            >
              <div style={{ height: `${(one[series] / top) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="dates">
          {[days[0], days[Math.floor(days.length / 2)], days.at(-1)].map((one) =>
            one ? <span key={one.date}>{day(one.date, locale, 'short')}</span> : null,
          )}
        </div>
      </div>
      <details>
        <summary>{t.overview.asTable}</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">{t.overview.day}</th>
              <th scope="col">{t.overview.active}</th>
              <th scope="col">{t.overview.joined}</th>
            </tr>
          </thead>
          <tbody>
            {days.toReversed().map((one) => (
              <tr key={one.date}>
                <th scope="row">{day(one.date, locale)}</th>
                <td>{number(one.active, locale)}</td>
                <td>{number(one.joined, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
