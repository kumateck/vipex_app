import { memo, useCallback, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@mobile/components/ui/v2';
import { useSaveImage } from '../hooks/use-save-image';
import type { GalleryImage } from '../types/image-viewer.types';
import { ImageInfoPanel } from './image-info-panel';
import { ZoomableImage } from './zoomable-image';

type Props = { images: readonly GalleryImage[]; startIndex: number; onClose: () => void };

function TopButton(props: { icon: string; label: string; onPress: () => void; on?: boolean }) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={props.on === undefined ? undefined : { selected: props.on }}
      hitSlop={6}
      style={({ pressed }) => [styles.button, pressed ? styles.pressed : null]}
    >
      <Ionicons name={props.icon} size={24} color="#FFFFFF" />
    </Pressable>
  );
}

/** Full-screen pictures of a conversation: swipe between them, zoom, info and save. */
export const ImageViewer = memo(function ImageViewer({ images, startIndex, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const [chrome, setChrome] = useState(true);
  const [info, setInfo] = useState(false);
  const saver = useSaveImage();
  const current = images[index] ?? images[0];
  const toggleChrome = useCallback(() => setChrome((value) => !value), []);
  if (!current) return null;

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={styles.root}>
        <StatusBar barStyle="light-content" hidden={!chrome} />
        <FlatList
          data={images as GalleryImage[]}
          horizontal
          pagingEnabled
          scrollEnabled={!zoomed}
          initialScrollIndex={startIndex}
          getItemLayout={(_data, at) => ({ length: width, offset: width * at, index: at })}
          keyExtractor={(image) => image.key}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) =>
            setIndex(Math.round(event.nativeEvent.contentOffset.x / width))
          }
          renderItem={({ item }) => (
            <ZoomableImage
              url={item.url}
              name={item.name}
              onZoomChange={setZoomed}
              onTap={toggleChrome}
            />
          )}
        />
        {chrome ? (
          <View style={[styles.top, { paddingTop: insets.top + 4 }]}>
            <TopButton icon="close" label="Close" onPress={onClose} />
            <AppText variant="headline" style={styles.count} accessibilityLiveRegion="polite">
              {images.length > 1 ? `${index + 1} of ${images.length}` : ''}
            </AppText>
            <TopButton
              icon={info ? 'information-circle' : 'information-circle-outline'}
              label="Photo info"
              on={info}
              onPress={() => setInfo((value) => !value)}
            />
            <TopButton
              icon={saver.saving ? 'hourglass-outline' : 'download-outline'}
              label="Save to phone"
              onPress={() => !saver.saving && void saver.save(current)}
            />
          </View>
        ) : null}
        {chrome && info ? (
          <View style={[styles.bottom, { paddingBottom: insets.bottom }]}>
            <ImageInfoPanel image={current} />
          </View>
        ) : null}
      </GestureHandlerRootView>
    </Modal>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 6,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  count: { flex: 1, color: '#FFFFFF', textAlign: 'center' },
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
});
