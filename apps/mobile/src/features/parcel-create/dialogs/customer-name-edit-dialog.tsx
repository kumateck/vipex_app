import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, View } from 'react-native';
import { AppText, Button, Card, TextField } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { useBookingCustomerNameEdit } from '../hooks';

export function CustomerNameEditDialog({
  editor,
  title,
}: {
  editor: ReturnType<typeof useBookingCustomerNameEdit>;
  title: string;
}) {
  const { theme } = useAppearance();
  return (
    <Modal visible={editor.open} transparent animationType="slide" onRequestClose={editor.close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.55)',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        >
          <Card>
            <Text style={{ color: theme.colors.text, fontSize: 20, fontWeight: '700' }}>
              Edit {title.toLowerCase()} customer
            </Text>
            <AppText variant="subhead" tone="muted">
              {editor.telephone}
              {editor.telephone2 ? ` / ${editor.telephone2}` : ''}
            </AppText>
            <TextField
              label="Customer name"
              value={editor.fullname}
              onChangeText={editor.setFullname}
              maxLength={255}
              editable={!editor.saving}
              autoFocus
            />
            <AppText variant="subhead" tone="muted">
              The existing customer is updated. Their telephone numbers stay the same.
            </AppText>
            <View style={{ gap: 10 }}>
              <Button
                title="Save changes"
                onPress={() => void editor.save()}
                loading={editor.saving}
                disabled={editor.saving || !editor.fullname.trim()}
              />
              <Button
                title="Cancel"
                variant="secondary"
                onPress={editor.close}
                disabled={editor.saving}
              />
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
