import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomSheet, Button, TextField } from '@mobile/components/ui/v2';
import { joinCodeFrom } from '../utils/meeting-format';

type Props = { visible: boolean; onClose: () => void; onJoin: (code: string) => void };

/** Join a meeting someone shared: type its code or paste its link. */
export const JoinCodeSheet = memo(function JoinCodeSheet({ visible, onClose, onJoin }: Props) {
  const [text, setText] = useState('');
  const code = joinCodeFrom(text);
  const showError = Boolean(text.trim()) && !code;
  const submit = () => {
    if (!code) return;
    setText('');
    onJoin(code);
  };
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Join a meeting">
      <View style={styles.body}>
        <TextField
          label="Meeting code or link"
          value={text}
          onChangeText={setText}
          placeholder="abc-defg-hjk"
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
          returnKeyType="go"
          onSubmitEditing={submit}
          error={showError ? 'Enter a code like abc-defg-hjk or a meeting link.' : null}
        />
        <Button title="Join" icon="enter-outline" onPress={submit} disabled={!code} fullWidth />
      </View>
    </BottomSheet>
  );
});

const styles = StyleSheet.create({ body: { gap: 16, paddingHorizontal: 20, paddingBottom: 8 } });
