import { memo } from 'react';
import { HEADER_FONT_SIZE, UI_FONT_SIZE } from '@/shared/theme/typography-tokens';
import { DENSITY_OPTIONS, FONT_OPTIONS, HEADING_OPTIONS, RADIUS_OPTIONS } from '../../config';
import { useAppearanceSettings } from '../../hooks/use-appearance-settings';
import { FontSizeInput } from './font-size-input';
import { InterfacePreview } from './interface-preview';
import { OptionSelect } from './option-select';
import { SettingRow, SettingsCard, SettingsSectionTitle } from './setting-row';

export const TypographyDensitySection = memo(function TypographyDensitySection() {
  const s = useAppearanceSettings();

  return (
    <section aria-labelledby="appearance-typography-title">
      <SettingsSectionTitle id="appearance-typography-title">
        Typography and density
      </SettingsSectionTitle>
      <SettingsCard>
        <SettingRow
          label="Body font size"
          hint="Text, labels, menus and table rows"
          htmlFor="appearance-ui-font-size"
        >
          <FontSizeInput
            id="appearance-ui-font-size"
            label="Body font size"
            value={s.uiFontSize}
            min={UI_FONT_SIZE.min}
            max={UI_FONT_SIZE.max}
            onChange={s.setUiFontSize}
          />
        </SettingRow>
        <SettingRow
          label="Header font size"
          hint="Card, section and dialog titles"
          htmlFor="appearance-header-font-size"
        >
          <FontSizeInput
            id="appearance-header-font-size"
            label="Header font size"
            value={s.headerFontSize}
            min={HEADER_FONT_SIZE.min}
            max={HEADER_FONT_SIZE.max}
            onChange={s.setHeaderFontSize}
          />
        </SettingRow>
        <SettingRow
          label="Density"
          hint="Spacing in cards, tables and controls"
          htmlFor="appearance-density"
        >
          <OptionSelect
            id="appearance-density"
            label="Density"
            value={s.density}
            options={DENSITY_OPTIONS}
            onChange={s.setDensity}
          />
        </SettingRow>
        <SettingRow
          label="Corner radius"
          hint="Applies across the workspace"
          htmlFor="appearance-radius"
        >
          <OptionSelect
            id="appearance-radius"
            label="Corner radius"
            value={s.radius}
            options={RADIUS_OPTIONS}
            onChange={s.setRadius}
          />
        </SettingRow>
        <SettingRow label="Body font" htmlFor="appearance-font">
          <OptionSelect
            id="appearance-font"
            label="Body font"
            value={s.font}
            options={FONT_OPTIONS}
            onChange={s.setFont}
          />
        </SettingRow>
        <SettingRow label="Header font" htmlFor="appearance-heading">
          <OptionSelect
            id="appearance-heading"
            label="Header font"
            value={s.heading}
            options={HEADING_OPTIONS}
            onChange={s.setHeading}
          />
        </SettingRow>
      </SettingsCard>
      <InterfacePreview />
    </section>
  );
});
