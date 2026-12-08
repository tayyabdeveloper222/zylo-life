import React from 'react';
import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof Feather>['name'];

type Props = {
  name: IconName;
  size?: number;
  color?: string;
};

export default function Icon({ name, size = 22, color = '#000000' }: Props) {
  return <Feather name={name} size={size} color={color} />;
}