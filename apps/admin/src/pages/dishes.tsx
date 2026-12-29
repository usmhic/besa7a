import { DISHES, fill, SLOTS, type Dish, type Slot } from '@besa7a/core';
import type { AdminDish } from '@besa7a/core/admin';
import { useState } from 'react';
import { useErrorText, Waiting } from '../parts/error-text';
import { PageTitle } from '../parts/shell';
import { number } from '../format';
import { useLanguage } from '../state/language';
import { useApi, useLoad } from '../state/session';

const files = import.meta.glob<string>('../../../mobile/assets/dishes/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});
const pictures = Object.fromEntries(
  Object.entries(files).map(([path, address]) => [path.match(/(\w+)\.webp$/)![1], address]),
);

/** Each dish once, under the first meal it suits. */
const MENU = SLOTS.map((slot) => ({
  slot,
  dishes: (DISHES as readonly Dish[]).filter((dish) => dish.slots[0] === slot),
})).filter(({ dishes }) => dishes.length > 0);

export function Dishes() {
  const { t, app, locale } = useLanguage();
  const words = t.dishes;
  const call = useApi();
  const errorText = useErrorText();
  const loaded = useLoad((api) => api.dishes());
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ dish: string; error: unknown } | null>(null);

  async function change({ id, off }: AdminDish) {
    setBusy(id);
    setProblem(null);
    try {
      await call((api) => api.setDish(id, !off));
      loaded.reload();
    } catch (error) {
      setProblem({ dish: id, error });
    }
    setBusy(null);
  }

  const card = (dish: Dish) => {
    const state = loaded.data!.find(({ id }) => id === dish.id)!;
    const name = app.dishes[dish.id as keyof typeof app.dishes];
    const people = state.people === null ? t.few : number(state.people, locale);
    return (
      <li key={dish.id} className={state.off ? 'card dish off' : 'card dish'}>
        <img src={pictures[dish.id]} alt="" width="96" height="96" loading="lazy" />
        <div>
          <h3>{name}</h3>
          <p className="quiet">
            {`${number(dish.kcal, locale)} ${app.common.kcal} · ${dish.protein} g ${app.common.proteinShort}`}
          </p>
          <p className="quiet">{fill(words.people, { n: people })}</p>
          <label className="switch">
            <input
              type="checkbox"
              role="switch"
              aria-label={name}
              checked={!state.off}
              disabled={busy === dish.id}
              onChange={() => change(state)}
            />
            <span>{state.off ? words.off : words.on}</span>
          </label>
          {problem?.dish === dish.id ? (
            <p className="problem" role="alert">
              {errorText(problem.error)}
            </p>
          ) : null}
        </div>
      </li>
    );
  };

  return (
    <>
      <PageTitle title={t.sections.dishes} about={words.about} />
      <Waiting of={loaded} />
      {loaded.data
        ? MENU.map(({ slot, dishes }: { slot: Slot; dishes: Dish[] }) => (
            <section key={slot}>
              <h2>{app.slots[slot]}</h2>
              <ul className="dishes">{dishes.map(card)}</ul>
            </section>
          ))
        : null}
    </>
  );
}
