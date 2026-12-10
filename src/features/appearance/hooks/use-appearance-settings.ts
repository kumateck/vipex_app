import { useShallow } from 'zustand/react/shallow';
import { useAppearanceStore } from '@/stores/appearance-store';

/** Appearance values and setters for the settings page (one subscription, shallow-compared). */
export function useAppearanceSettings() {
  return useAppearanceStore(
    useShallow((state) => ({
      theme: state.theme,
      setTheme: state.setTheme,
      style: state.style,
      setStyle: state.setStyle,
      baseColor: state.baseColor,
      setBaseColor: state.setBaseColor,
      themeColor: state.themeColor,
      setThemeColor: state.setThemeColor,
      chartColor: state.chartColor,
      setChartColor: state.setChartColor,
      radius: state.radius,
      setRadius: state.setRadius,
      font: state.font,
      setFont: state.setFont,
      heading: state.heading,
      setHeading: state.setHeading,
      density: state.density,
      setDensity: state.setDensity,
      reduceMotion: state.reduceMotion,
      setReduceMotion: state.setReduceMotion,
      navigationLayout: state.navigationLayout,
      setNavigationLayout: state.setNavigationLayout,
      uiFontSize: state.uiFontSize,
      setUiFontSize: state.setUiFontSize,
      headerFontSize: state.headerFontSize,
      setHeaderFontSize: state.setHeaderFontSize,
      reset: state.reset,
    })),
  );
}
