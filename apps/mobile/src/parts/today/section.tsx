import { type ReactNode } from 'react';
import { Card, Text } from '@/ui';

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card>
    <Text size="heading">{title}</Text>
    {children}
  </Card>
);
