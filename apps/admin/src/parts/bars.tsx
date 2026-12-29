import type { Hidden } from '@besa7a/core/admin';
import { number } from '../format';
import { useLanguage } from '../state/language';

/** How many people gave each answer. Small groups are named, not counted. */
export function Bars({ title, rows }: { title: string; rows: { label: string; value: Hidden }[] }) {
  const { t, locale } = useLanguage();
  const top = Math.max(1, ...rows.map(({ value }) => value ?? 0));
  return (
    <table className="bars">
      <caption>{title}</caption>
      <tbody>
        {rows.map(({ label, value }) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>
              {value ? <span className="bar" style={{ width: `${(value / top) * 100}%` }} /> : null}
              <span className={value === null ? 'few' : undefined}>
                {value === null ? t.few : number(value, locale)}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
