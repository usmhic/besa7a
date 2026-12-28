import { leave, Sheet } from '@/native/sheet';
import { LoginFields } from '@/parts/login-fields';
import { useStore } from '@/state/store';
import { Text, useColors } from '@/ui';

/** An email and a password, so the plan can be found again on another phone. */
export default function Keep() {
  const { t, keep } = useStore();
  const colors = useColors();
  return (
    <Sheet home="/me">
      <Text size="heading">{t.me.keep}</Text>
      <Text color={colors.muted}>{t.me.accountHint}</Text>
      <LoginFields
        fresh
        label={t.common.save}
        submit={async (login) => {
          await keep(login);
          leave('/me');
        }}
      />
    </Sheet>
  );
}
