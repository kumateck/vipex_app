import { memo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppearanceSettings } from '../../hooks/use-appearance-settings';
import { OptionSelect } from './option-select';
import { SettingRow, SettingsCard } from './setting-row';

const MOTION_OPTIONS = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' },
] as const;

/** Collapsed by default, as in ORYX. Holds reduce motion and reset. */
export const AdvancedSection = memo(function AdvancedSection() {
  const { reduceMotion, setReduceMotion, reset } = useAppearanceSettings();
  const [open, setOpen] = useState(false);

  return (
    <section>
      <div className="mt-5 mb-2.5 flex justify-between">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-expanded={open}
          aria-controls="appearance-advanced"
          onClick={() => setOpen((value) => !value)}
        >
          Advanced
          {open ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={reset}>
          Reset to default
        </Button>
      </div>
      {open ? (
        <div id="appearance-advanced">
          <SettingsCard>
            <SettingRow
              label="Reduce motion"
              hint="Shorten animations and transitions"
              htmlFor="appearance-reduce-motion"
            >
              <OptionSelect
                id="appearance-reduce-motion"
                label="Reduce motion"
                value={reduceMotion ? 'on' : 'off'}
                options={MOTION_OPTIONS}
                onChange={(value) => setReduceMotion(value === 'on')}
              />
            </SettingRow>
          </SettingsCard>
        </div>
      ) : null}
    </section>
  );
});
