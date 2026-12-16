import { Pressable, View } from 'react-native';
import { AppText, Button } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { useDeliveryHandoverForm } from '../../hooks';
import { AddRiderSecondReceiverFields } from './add-rider-second-receiver-fields';

export function RiderThirdPartyFields({
  receiver,
  secondReceiver,
  disabled,
}: {
  receiver: ReturnType<typeof useDeliveryHandoverForm>['receiver'];
  secondReceiver: ReturnType<typeof useDeliveryHandoverForm>['secondReceiver'];
  disabled: boolean;
}) {
  const { theme } = useAppearance();
  if (secondReceiver.editing) return <AddRiderSecondReceiverFields form={secondReceiver} />;

  return (
    <View style={{ gap: 10 }}>
      <AppText variant="footnote" weight="600" tone="muted">
        Who is receiving the parcel?
      </AppText>
      {(['main', 'second'] as const).map((target) => {
        const unavailable = target === 'second' && !receiver.hasSecondReceiver;
        const selected = receiver.target === target;
        return (
          <Pressable
            key={target}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled: disabled || unavailable }}
            disabled={disabled || unavailable}
            onPress={() => receiver.setTarget(target)}
            style={{
              padding: 12,
              borderWidth: 1,
              borderRadius: 8,
              borderColor: selected ? theme.colors.primary : theme.colors.textMuted,
              opacity: unavailable ? 0.5 : 1,
            }}
          >
            <AppText variant="subhead" weight="600">
              {target === 'main'
                ? `Main receiver: ${receiver.mainName}`
                : `Second receiver: ${receiver.secondName}`}
            </AppText>
            {unavailable ? null : (
              <AppText variant="subhead" tone="muted">
                {target === 'main' ? receiver.mainPhone : receiver.secondPhone}
              </AppText>
            )}
          </Pressable>
        );
      })}
      {receiver.hasSecondReceiver ? null : (
        <Button
          title="Add second receiver"
          variant="secondary"
          disabled={disabled}
          onPress={secondReceiver.open}
        />
      )}
      {receiver.error ? (
        <AppText variant="subhead" tone="danger">
          {receiver.error}
        </AppText>
      ) : null}
    </View>
  );
}
