import { memo } from 'react';
import { Button } from '@/components/ui/button';
import type { ThemeMode } from '@/stores/appearance-store';
import {
  BASE_COLOR_OPTIONS,
  CHART_COLOR_OPTIONS,
  COLOR_OPTIONS,
  NAVIGATION_LAYOUT_OPTIONS,
  STYLE_OPTIONS,
} from '../../config';
import { useAppearanceSettings } from '../../hooks/use-appearance-settings';
import { OptionSelect } from './option-select';
import { SettingRow, SettingsCard, SettingsSectionTitle } from './setting-row';

const MODES: Array<{ value: ThemeMode; label: string }> = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export const VisualStyleSection = memo(function VisualStyleSection() {
  const s = useAppearanceSettings();
  const styleHint = STYLE_OPTIONS.find((option) => option.value === s.style)?.description;
  const layoutHint = NAVIGATION_LAYOUT_OPTIONS.find(
    (option) => option.value === s.navigationLayout,
  )?.description;

  return (
    <section aria-labelledby="appearance-visual-title">
      <SettingsSectionTitle id="appearance-visual-title">Visual style</SettingsSectionTitle>
      <SettingsCard>
        <SettingRow label="Mode">
          <div className="flex gap-1" role="group" aria-label="Theme mode">
            {MODES.map((mode) => (
              <Button
                key={mode.value}
                type="button"
                size="sm"
                variant={s.theme === mode.value ? 'secondary' : 'ghost'}
                aria-pressed={s.theme === mode.value}
                onClick={() => s.setTheme(mode.value)}
              >
                {mode.label}
              </Button>
            ))}
          </div>
        </SettingRow>
      </SettingsCard>
      <SettingsCard>
        <SettingRow label="Style" hint={styleHint} htmlFor="appearance-style">
          <OptionSelect
            id="appearance-style"
            label="Style"
            value={s.style}
            options={STYLE_OPTIONS}
            onChange={s.setStyle}
          />
        </SettingRow>
        <SettingRow label="Accent" hint="Buttons, links and highlights" htmlFor="appearance-accent">
          <OptionSelect
            id="appearance-accent"
            label="Accent"
            value={s.themeColor}
            options={COLOR_OPTIONS}
            onChange={s.setThemeColor}
            swatches
          />
        </SettingRow>
        <SettingRow
          label="Base colour"
          hint="Backgrounds, borders and muted text"
          htmlFor="appearance-base-color"
        >
          <OptionSelect
            id="appearance-base-color"
            label="Base colour"
            value={s.baseColor}
            options={BASE_COLOR_OPTIONS}
            onChange={s.setBaseColor}
            swatches
          />
        </SettingRow>
        <SettingRow label="Chart colour" hint="Charts and graphs" htmlFor="appearance-chart-color">
          <OptionSelect
            id="appearance-chart-color"
            label="Chart colour"
            value={s.chartColor}
            options={CHART_COLOR_OPTIONS}
            onChange={s.setChartColor}
            swatches
          />
        </SettingRow>
      </SettingsCard>
      <SettingsCard>
        <SettingRow label="Navigation layout" hint={layoutHint} htmlFor="appearance-navigation">
          <OptionSelect
            id="appearance-navigation"
            label="Navigation layout"
            value={s.navigationLayout}
            options={NAVIGATION_LAYOUT_OPTIONS}
            onChange={s.setNavigationLayout}
          />
        </SettingRow>
      </SettingsCard>
    </section>
  );
});
