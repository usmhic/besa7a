import { useRef, useState } from 'react';
import type { Credentials } from '@/api';
import { useStore } from '@/state/store';
import { Button, type ButtonRef, Field, type FieldRef } from '@/ui';

export function LoginFields(props: {
  label: string;
  /** A new password: offer to save it and say how long it must be. */
  fresh?: boolean;
  submit: (login: Credentials) => Promise<void>;
}) {
  const { t } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordField = useRef<FieldRef>(null);
  const button = useRef<ButtonRef>(null);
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
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordField.current?.focus()}
      />
      <Field
        ref={passwordField}
        label={t.me.password}
        placeholder={props.fresh ? t.me.passwordHint : undefined}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete={props.fresh ? 'new-password' : 'current-password'}
        returnKeyType="go"
        onSubmitEditing={() => button.current?.press()}
      />
      <Button
        ref={button}
        label={props.label}
        disabled={!email.includes('@') || password.length < 8}
        onPress={() => props.submit({ email, password })}
      />
    </>
  );
}
