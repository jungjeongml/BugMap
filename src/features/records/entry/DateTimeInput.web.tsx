import type { CSSProperties } from 'react';
import { mapFlowColors as colors } from '../../../theme/tokens';
import type { DateTimeInputProps } from './DateTimeInput';

export function DateTimeInput({ mode, value, onChange, disabled }: DateTimeInputProps) {
  const label = mode === 'date' ? '날짜 선택' : '시간 선택';
  return <label style={wrapper}>{label}<input aria-label={label} type={mode} value={value} onChange={event => onChange(event.currentTarget.value)} style={input} disabled={disabled} /></label>;
}

const wrapper: CSSProperties = { display: 'flex', flex: 1, flexDirection: 'column', gap: 4, color: colors.text, fontSize: 14, minWidth: 0 };
const input: CSSProperties = { boxSizing: 'border-box', width: '100%', color: colors.text, colorScheme: 'dark', font: 'inherit', background: colors.formField, border: `1px solid ${colors.formFieldBorder}`, borderRadius: 14, height: 48, paddingInline: 12 };
