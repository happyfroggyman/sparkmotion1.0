
import React from 'react';
import { Input } from './input';

interface TimeInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function TimeInput({ value, onChange, ...props }: TimeInputProps) {
  return (
    <Input
      type="time"
      value={value}
      onChange={onChange}
      {...props}
    />
  );
}
