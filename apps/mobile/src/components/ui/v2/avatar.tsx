import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { AppText } from './app-text';
import { initialsOf, toneIndexOf } from './avatar-utils';

export type Presence = 'online' | 'away' | 'busy' | 'offline';

type AvatarProps = {
  name: string;
  uri?: string | null;
  size?: number;
  presence?: Presence | null;
  /** Groups get a rounded square, people a circle (Dodo pattern). */
  shape?: 'circle' | 'square';
};

export const Avatar = memo(function Avatar({
  name,
  uri,
  size = 44,
  presence = null,
  shape = 'circle',
}: AvatarProps) {
  const { theme } = useAppearance();
  const c = theme.colors;
  const tones = [c.info, c.success, c.warning, c.accent, c.danger, c.primary];
  const tone = tones[toneIndexOf(name, tones.length)]!;
  const radius = shape === 'circle' ? size / 2 : size * 0.3;
  const presenceColor = {
    online: c.indicatorOnline,
    away: c.warning,
    busy: c.danger,
    offline: c.indicatorMuted,
  };
  const dot = Math.max(10, Math.round(size * 0.26));
  return (
    <View
      style={{ width: size, height: size }}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size, borderRadius: radius }} />
      ) : (
        <View
          style={[
            styles.fallback,
            { width: size, height: size, borderRadius: radius, backgroundColor: `${tone}24` },
          ]}
        >
          <AppText
            weight="700"
            maxFontSizeMultiplier={1}
            style={{
              color: tone,
              fontSize: Math.round(size * 0.36),
              lineHeight: Math.round(size * 0.44),
            }}
          >
            {initialsOf(name)}
          </AppText>
        </View>
      )}
      {presence ? (
        <View
          style={[
            styles.dot,
            {
              width: dot,
              height: dot,
              borderRadius: dot / 2,
              backgroundColor: presenceColor[presence],
              borderColor: c.card,
            },
          ]}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', right: -1, bottom: -1, borderWidth: 2 },
});
