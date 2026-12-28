import { useState } from 'react';
import type { Credentials } from '@/api';
import { useStore } from '@/state/store';
import { Button, Field } from '@/ui';

export function LoginFields(props: {
  label: string;
  /** A new password: offer to save it and say how long it must be. */
  fresh?: boolean;
  submit: (login: Credentials) => Promise<void>;
}) {
  const { t } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  return (
    <>
      <Field
        label={t.me.email}
        value={email}
        onChangeText={setEmail}
        inputMode="email"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />
      <Field
        label={t.me.password}
        placeholder={props.fresh ? t.me.passwordHint : undefined}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete={props.fresh ? 'new-password' : 'current-password'}
      />
      <Button
        label={props.label}
        disabled={!email.includes('@') || password.length < 8}
        onPress={() => props.submit({ email, password })}
      />
    </>
  );
}
