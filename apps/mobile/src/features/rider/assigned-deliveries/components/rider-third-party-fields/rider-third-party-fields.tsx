import { Pressable, View } from 'react-native';
import { AppText } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { useDeliveryHandoverForm } from '../../hooks';

export function RiderThirdPartyFields({
  receiver,
  disabled,
}: {
  receiver: ReturnType<typeof useDeliveryHandoverForm>['receiver'];
  disabled: boolean;
}) {
  const { theme } = useAppearance();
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
            <AppText variant="subhead" tone="muted">
              {target === 'main' ? receiver.mainPhone : receiver.secondPhone}
            </AppText>
          </Pressable>
        );
      })}
      <AppText variant="subhead" tone="muted">
        {receiver.hasSecondReceiver
          ? 'Ask the selected receiver to sign below.'
          : 'For third-party delivery, ask the delivery cashier to add a second receiver, then refresh.'}
      </AppText>
      {receiver.error ? (
        <AppText variant="subhead" tone="danger">
          {receiver.error}
        </AppText>
      ) : null}
    </View>
  );
}
