import { useState } from 'react';
import { Text } from 'react-native';
import { AppButton, AppCard, AppSelectField } from '@mobile/components/ui/mobile';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { ReceiverDelegationMode } from '@/shared/shipments/receiver-cashier-delegation';
import type { useReceiverDelegation } from '../../hooks/use-receiver-delegation';

const modes = [
  { value: 'assist', label: 'Assist · original cashier confirms' },
  { value: 'cover', label: 'Cover · delegate can confirm on desktop' },
];

export function ReceiverDelegationPanel({
  delegation,
}: {
  delegation: ReturnType<typeof useReceiverDelegation>;
}) {
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState(false);
  const [delegateId, setDelegateId] = useState('');
  const [mode, setMode] = useState<ReceiverDelegationMode>('assist');
  const { theme } = useAppearance();
  const { data, error, busy } = delegation;
  if (!delegation.visible) return null;
  return (
    <AppCard>
      <AppButton
        title={open ? 'Close receiver delegation' : 'Receiver delegation'}
        variant="secondary"
        onPress={() => {
          if (!open) void delegation.refresh();
          setOpen(!open);
        }}
      />
      {open ? (
        <>
          {error ? (
            <Text accessibilityRole="alert" style={{ color: theme.colors.danger }}>
              {error}
            </Text>
          ) : null}
          {data?.sessionId ? (
            <>
              <AppSelectField
                label="Cashier"
                placeholder="Choose a receiver cashier"
                value={delegateId}
                options={data.eligible.map(({ id, fullname }) => ({ value: id, label: fullname }))}
                onValueChange={setDelegateId}
              />
              <AppSelectField
                label="Delegation mode"
                value={mode}
                options={modes}
                onValueChange={(value) => setMode(value === 'cover' ? 'cover' : 'assist')}
              />
              <AppButton
                title="Assign delegate"
                disabled={!delegateId || busy}
                onPress={() => void delegation.assign(delegateId, mode)}
              />
              {data.assigned.map((person) => (
                <AppButton
                  key={person.id}
                  title={`End ${person.mode} delegation for ${person.delegateName}`}
                  variant="plain"
                  disabled={busy}
                  onPress={() => void delegation.revoke(person.id)}
                />
              ))}
            </>
          ) : (
            <Text style={{ color: theme.colors.textMuted }}>
              Open a cashier session to assign a delegate.
            </Text>
          )}
          {data?.workingFor.map((item) => (
            <Text key={item.id} style={{ color: theme.colors.text }}>
              Working for {item.ownerName} · {item.mode}
            </Text>
          ))}
          <AppButton
            title={report ? 'Hide delegation report' : 'View delegation report'}
            variant="plain"
            onPress={() => setReport(!report)}
          />
          {report && data ? (
            <>
              {data.work.length === 0 ? (
                <Text style={{ color: theme.colors.textMuted }}>
                  No delegated parcel work recorded.
                </Text>
              ) : null}
              {data.work.map((item) => (
                <Text
                  key={`${item.parcelId}:${item.workedAt}:${item.state}`}
                  style={{ color: theme.colors.text }}
                >
                  {item.bookingCode} · {item.delegateName} ·{' '}
                  {item.state === 'confirmed'
                    ? `Collected GHS ${(item.amountPsw / 100).toFixed(2)}`
                    : item.state === 'cancelled'
                      ? 'Cancelled'
                      : 'Prepared'}{' '}
                  · {new Date(item.workedAt).toLocaleString()}
                </Text>
              ))}
            </>
          ) : null}
        </>
      ) : null}
    </AppCard>
  );
}
