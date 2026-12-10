import { AdvancedSection } from './advanced-section';
import { TypographyDensitySection } from './typography-density-section';
import { VisualStyleSection } from './visual-style-section';

/** Appearance settings, laid out like ORYX: grouped setting rows in a narrow column. */
export function AppearanceSettings() {
  return (
    <div className="max-w-full">
      <div className="pb-6">
        <section
          className="mx-auto mt-2 mb-10 w-full max-w-[760px] px-4"
          aria-labelledby="appearance-title"
        >
          <h1 id="appearance-title" className="mb-1.5 text-lg font-semibold">
            Appearance
          </h1>
          <p className="text-muted-foreground mb-5">
            Choose how your workspace looks. Changes save automatically in this browser.
          </p>
          <TypographyDensitySection />
          <VisualStyleSection />
          <AdvancedSection />
        </section>
      </div>
    </div>
  );
}
