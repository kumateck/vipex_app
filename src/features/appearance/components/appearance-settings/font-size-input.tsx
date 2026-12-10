import { memo, useState } from 'react';
import { Input } from '@/components/ui/input';

type FontSizeInputProps = {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

/**
 * A whole-pixel number field. Values inside the range apply as you type; anything else is
 * clamped when the field loses focus, so typing "16" does not briefly snap to the minimum.
 */
export const FontSizeInput = memo(function FontSizeInput({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: FontSizeInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (raw: string) => {
    const parsed = Number(raw);
    if (raw.trim() === '' || !Number.isFinite(parsed)) return;
    onChange(Math.min(max, Math.max(min, Math.round(parsed))));
  };

  return (
    <>
      <Input
        id={id}
        aria-label={label}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        className="w-16 text-right tabular-nums"
        value={draft ?? String(value)}
        onChange={(event) => {
          const raw = event.target.value;
          setDraft(raw);
          const parsed = Number(raw);
          if (raw.trim() !== '' && Number.isInteger(parsed) && parsed >= min && parsed <= max) {
            onChange(parsed);
          }
        }}
        onBlur={(event) => {
          commit(event.target.value);
          setDraft(null);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
      <span>px</span>
    </>
  );
});
