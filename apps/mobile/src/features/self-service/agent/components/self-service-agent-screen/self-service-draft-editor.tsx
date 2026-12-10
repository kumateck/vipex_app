import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card } from '@mobile/components/ui/v2';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { useSelfServiceDraftEditor } from '../../hooks';
import type { SelfServiceDraft, UpdateSelfServiceDraftInput } from '../../types';
import { SelfServiceContactFields } from './self-service-contact-fields';
import { SelfServiceParcelFields } from './self-service-parcel-fields';

type Props = {
  draft: SelfServiceDraft;
  saving: boolean;
  onSave: (input: UpdateSelfServiceDraftInput) => Promise<boolean>;
  onClose: () => void;
};

export function SelfServiceDraftEditor({ draft, saving, onSave, onClose }: Props) {
  const editor = useSelfServiceDraftEditor(draft, onSave, onClose);

  return (
    <Card>
      <AppText variant="title3" style={styles.title}>
        Edit booking details
      </AppText>
      <AppText variant="subhead" tone="muted" style={styles.text}>
        Correct anything the customer entered. Changing a saved customer&apos;s record needs
        customer update permission.
      </AppText>
      <SelfServiceContactFields
        title="Sender"
        contact={editor.contacts.sender}
        error={editor.errors.sender}
        onChange={(field, value) => editor.onContactChange('sender', field, value)}
      />
      <SelfServiceContactFields
        title="Receiver"
        contact={editor.contacts.receiver}
        error={editor.errors.receiver}
        onChange={(field, value) => editor.onContactChange('receiver', field, value)}
      />
      <SelfServiceParcelFields
        destination={editor.destination}
        parcel={editor.parcel}
        error={editor.errors.parcel}
      />
      <View style={styles.actions}>
        <Button
          title="Save booking details"
          loading={saving}
          disabled={!editor.valid}
          onPress={() => void editor.save()}
        />
        <Button title="Cancel" variant="ghost" disabled={saving} onPress={onClose} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { ...mobileTextStyles.title3 },
  text: { ...mobileTextStyles.subhead },
  actions: { gap: mobileSpacing.xs },
});
