import type { AppearanceMode } from '@mobile/lib/storage';
import { darkPalette, lightPalette, type ThemeColors } from './palette';

export type ThemeScheme = 'light' | 'dark';

/** Conversation roles (web: `src/shared/theme/chat-tokens.css`). */
export type ChatColors = {
  canvas: string;
  bubbleOwn: string;
  bubbleOwnText: string;
  bubbleIncoming: string;
  bubbleIncomingText: string;
  bubbleMeta: string;
  quote: string;
  ownQuote: string;
  highlight: string;
  unreadBadge: string;
  unreadBadgeText: string;
  callStage: string;
  callStageText: string;
  senders: readonly string[];
};

export type AppTheme = {
  scheme: ThemeScheme;
  mode: AppearanceMode;
  statusBarStyle: 'dark' | 'light';
  colors: ThemeColors;
  chat: ChatColors;
};

function chatColors(colors: ThemeColors, scheme: ThemeScheme): ChatColors {
  const dark = scheme === 'dark';
  return {
    canvas: colors.bg,
    bubbleOwn: colors.primary,
    bubbleOwnText: colors.primaryText,
    bubbleIncoming: colors.card,
    bubbleIncomingText: colors.text,
    bubbleMeta: colors.textSubtle,
    quote: dark ? '#202020' : '#F0F0F0',
    ownQuote: dark ? 'rgba(28,15,0,0.14)' : 'rgba(255,251,235,0.16)',
    highlight: colors.selected,
    unreadBadge: colors.primary,
    unreadBadgeText: colors.primaryText,
    callStage: '#0A0A0A',
    callStageText: '#FAFAFA',
    senders: [
      colors.info,
      colors.success,
      colors.warning,
      colors.danger,
      colors.accent,
      colors.text,
    ],
  };
}

export function createTheme(mode: AppearanceMode, scheme: ThemeScheme): AppTheme {
  const colors: ThemeColors = scheme === 'dark' ? darkPalette : lightPalette;
  return {
    scheme,
    mode,
    statusBarStyle: scheme === 'dark' ? 'light' : 'dark',
    colors,
    chat: chatColors(colors, scheme),
  };
}
