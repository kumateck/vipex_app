import { memo, useState } from 'react';
import { ActivityIndicator, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { AppText } from '@mobile/components/ui/v2';

type Props = {
  url: string;
  name: string;
  /** True while zoomed in, so the gallery stops swiping. */
  onZoomChange: (zoomed: boolean) => void;
  onTap: () => void;
};

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;

/** One picture: pinch to zoom, drag while zoomed, double-tap to zoom in and out, tap for controls. */
export const ZoomableImage = memo(function ZoomableImage({
  url,
  name,
  onZoomChange,
  onTap,
}: Props) {
  const { width, height } = useWindowDimensions();
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [zoomed, setZoomed] = useState(false);
  const setZoom = (next: boolean) => {
    setZoomed(next);
    onZoomChange(next);
  };
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const reset = () => {
    'worklet';
    scale.value = withTiming(1);
    savedScale.value = 1;
    x.value = withTiming(0);
    y.value = withTiming(0);
    savedX.value = 0;
    savedY.value = 0;
    runOnJS(setZoom)(false);
  };

  const pinch = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = Math.min(MAX_SCALE, Math.max(0.8, savedScale.value * event.scale));
    })
    .onEnd(() => {
      if (scale.value <= 1.05) {
        reset();
        return;
      }
      savedScale.value = scale.value;
      runOnJS(setZoom)(true);
    });

  // Dragging only moves the picture while zoomed; otherwise the gallery swipes.
  const pan = Gesture.Pan()
    .enabled(zoomed)
    .averageTouches(true)
    .onUpdate((event) => {
      const limitX = (width * (scale.value - 1)) / 2;
      const limitY = (height * (scale.value - 1)) / 2;
      x.value = Math.min(limitX, Math.max(-limitX, savedX.value + event.translationX));
      y.value = Math.min(limitY, Math.max(-limitY, savedY.value + event.translationY));
    })
    .onEnd(() => {
      savedX.value = x.value;
      savedY.value = y.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (savedScale.value > 1) {
        reset();
        return;
      }
      scale.value = withTiming(DOUBLE_TAP_SCALE);
      savedScale.value = DOUBLE_TAP_SCALE;
      runOnJS(setZoom)(true);
    });

  const singleTap = Gesture.Tap()
    .requireExternalGestureToFail(doubleTap)
    .onEnd(() => {
      runOnJS(onTap)();
    });

  const gesture = Gesture.Simultaneous(pinch, pan, Gesture.Exclusive(doubleTap, singleTap));

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <View style={[styles.page, { width, height }]}>
      <GestureDetector gesture={gesture}>
        <Animated.View style={[styles.fill, style]}>
          <Animated.Image
            source={{ uri: url }}
            style={styles.fill}
            resizeMode="contain"
            accessibilityLabel={`Photo ${name}`}
            accessibilityHint="Pinch or double-tap to zoom"
            onLoad={() => setState('ready')}
            onError={() => setState('failed')}
          />
        </Animated.View>
      </GestureDetector>
      {state === 'loading' ? <ActivityIndicator style={styles.overlay} color="#FFFFFF" /> : null}
      {state === 'failed' ? (
        <AppText variant="body" style={[styles.overlay, styles.error]}>
          This photo did not load.
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  page: { alignItems: 'center', justifyContent: 'center' },
  fill: { width: '100%', height: '100%' },
  overlay: { position: 'absolute' },
  error: { color: 'rgba(255,255,255,0.8)' },
});
