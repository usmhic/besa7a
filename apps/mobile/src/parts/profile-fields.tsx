import {
  AVOIDS,
  CONDITIONS,
  GOALS,
  LEVELS,
  PLACES,
  SEXES,
  SPORTS,
  type Profile,
} from '@besa7a/core';
import { toNumber } from '@/domain/number';
import { NumberField, Pick, Section, Toggle } from '@/native/form';
import { useLanguage } from '@/state/store';

/** A profile while it is being typed: numbers are still text. */
export type Draft = Omit<Profile, 'birthYear' | 'heightCm' | 'weightKg'> &
  Record<'birthYear' | 'heightCm' | 'weightKg', string>;

export const toDraft = (profile: Profile): Draft => ({
  ...profile,
  birthYear: String(profile.birthYear),
  heightCm: String(profile.heightCm),
  weightKg: String(profile.weightKg),
});
export const fromDraft = (draft: Draft): Profile => ({
  ...draft,
  birthYear: toNumber(draft.birthYear),
  heightCm: toNumber(draft.heightCm),
  weightKg: toNumber(draft.weightKg),
});
export const bodyIsFilled = (draft: Draft): boolean =>
  [draft.birthYear, draft.heightCm, draft.weightKg].every((text) => toNumber(text) > 0);

interface Props {
  draft: Draft;
  change: (part: Partial<Draft>) => void;
}

const options = <T extends string>(values: readonly T[], labels: Record<T, string>) =>
  values.map((value) => ({ value, label: labels[value] }));

const toggled = <T,>(list: readonly T[], item: T): T[] =>
  list.includes(item) ? list.filter((other) => other !== item) : [...list, item];

export function GoalFields({ draft, change, title }: Props & { title?: string }) {
  const { t } = useLanguage();
  return (
    <Section title={title}>
      <Pick
        open
        options={options(GOALS, t.goals)}
        selected={draft.goal}
        onSelect={(goal) => change({ goal })}
      />
    </Section>
  );
}

export function BodyFields({ draft, change, footer }: Props & { footer?: string }) {
  const { t } = useLanguage();
  return (
    <>
      <Section footer={footer}>
        <NumberField
          label={t.fields.birthYear}
          value={draft.birthYear}
          onChange={(birthYear) => change({ birthYear })}
          maxLength={4}
          placeholder="1995"
        />
        <NumberField
          label={t.fields.height}
          suffix={t.common.cm}
          value={draft.heightCm}
          onChange={(heightCm) => change({ heightCm })}
          maxLength={3}
          placeholder="170"
        />
        <NumberField
          decimal
          last
          label={t.fields.weight}
          suffix={t.common.kg}
          value={draft.weightKg}
          onChange={(weightKg) => change({ weightKg })}
          maxLength={5}
          placeholder="70"
        />
      </Section>
      <Section title={t.fields.sex}>
        <Pick
          open
          options={options(SEXES, t.sexes)}
          selected={draft.sex}
          onSelect={(sex) => change({ sex })}
        />
      </Section>
    </>
  );
}

export function TrainFields({ draft, change }: Props) {
  const { t } = useLanguage();
  return (
    <>
      <Section>
        <Pick
          label={t.fields.place}
          options={options(PLACES, t.places)}
          selected={draft.place}
          onSelect={(place) => change({ place })}
        />
        <Pick
          label={t.fields.level}
          options={options(LEVELS, t.levels)}
          selected={draft.level}
          onSelect={(level) => change({ level })}
        />
        <Pick
          label={t.fields.days}
          options={[2, 3, 4, 5].map((value) => ({ value, label: String(value) }))}
          selected={draft.daysPerWeek}
          onSelect={(daysPerWeek) => change({ daysPerWeek })}
        />
      </Section>
      <Section title={t.fields.sports}>
        {SPORTS.map((sport) => (
          <Toggle
            key={sport}
            label={t.sports[sport]}
            on={draft.sports.includes(sport)}
            onChange={() => change({ sports: toggled(draft.sports, sport) })}
          />
        ))}
      </Section>
    </>
  );
}

export function HealthFields({ draft, change, title }: Props & { title?: string }) {
  const { t } = useLanguage();
  return (
    <>
      <Section title={title} footer={t.welcome.medical}>
        {CONDITIONS.map((condition) => (
          <Toggle
            key={condition}
            label={t.conditions[condition].name}
            on={draft.conditions.includes(condition)}
            onChange={(on) =>
              change({
                conditions: toggled(draft.conditions, condition),
                // The careful answer until they say otherwise.
                ...(condition === 'diabetes' ? { sugarMedicine: on } : {}),
              })
            }
          />
        ))}
      </Section>
      {draft.conditions.includes('diabetes') ? (
        <Section footer={t.fields.sugarHint}>
          <Toggle
            label={t.fields.sugarMedicine}
            on={draft.sugarMedicine}
            onChange={(sugarMedicine) => change({ sugarMedicine })}
          />
        </Section>
      ) : null}
    </>
  );
}

export function FoodFields({
  draft,
  change,
  title,
  footer,
}: Props & { title?: string; footer?: string }) {
  const { t } = useLanguage();
  return (
    <>
      <Section title={title} footer={footer}>
        {AVOIDS.map((item) => (
          <Toggle
            key={item}
            label={t.avoids[item]}
            on={draft.avoid.includes(item)}
            onChange={() => change({ avoid: toggled(draft.avoid, item) })}
          />
        ))}
      </Section>
      <Section footer={t.fields.fastingHint}>
        <Toggle
          label={t.fields.fasting}
          on={draft.fasting}
          onChange={(fasting) => change({ fasting })}
        />
      </Section>
    </>
  );
}
