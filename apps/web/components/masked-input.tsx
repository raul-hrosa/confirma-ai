'use client';

import { useState, type InputHTMLAttributes } from 'react';
import { maskMoney, maskPhone } from '@/lib/masks';

type Props = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'defaultValue' | 'onChange'
> & {
  kind: 'phone' | 'money';
  defaultValue?: string;
};

/** Text input that formats what the person types (phone or money). The server still validates. */
export function MaskedInput({ kind, defaultValue = '', ...rest }: Props) {
  const mask = kind === 'phone' ? maskPhone : maskMoney;
  const [value, setValue] = useState(() => mask(defaultValue));
  return (
    <input
      {...rest}
      type={kind === 'phone' ? 'tel' : 'text'}
      inputMode={kind === 'phone' ? 'tel' : 'numeric'}
      autoComplete={kind === 'phone' ? 'tel' : 'off'}
      value={value}
      onChange={(e) => setValue(mask(e.target.value))}
    />
  );
}
