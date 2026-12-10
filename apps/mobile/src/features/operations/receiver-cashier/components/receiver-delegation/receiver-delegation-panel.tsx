import { useState } from 'react';
import { AppText, Button, Card, SelectField } from '@mobile/components/ui/v2';
import { Text } from 'react-native';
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
    <Card>
      <Button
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
            <AppText accessibilityRole="alert" variant="subhead" tone="danger">
              {error}
            </AppText>
          ) : null}
          {data?.sessionId ? (
            <>
              <SelectField
                label="Cashier"
                placeholder="Choose a receiver cashier"
                value={delegateId}
                options={data.eligible.map(({ id, fullname }) => ({ value: id, label: fullname }))}
                onChange={setDelegateId}
              />
              <SelectField
                label="Delegation mode"
                value={mode}
                options={modes}
                onChange={(value) => setMode(value === 'cover' ? 'cover' : 'assist')}
              />
              <Button
                title="Assign delegate"
                disabled={!delegateId || busy}
                onPress={() => void delegation.assign(delegateId, mode)}
              />
              {data.assigned.map((person) => (
                <Button
                  key={person.id}
                  title={`End ${person.mode} delegation for ${person.delegateName}`}
                  variant="ghost"
                  disabled={busy}
                  onPress={() => void delegation.revoke(person.id)}
                />
              ))}
            </>
          ) : (
            <AppText variant="subhead" tone="muted">
              Open a cashier session to assign a delegate.
            </AppText>
          )}
          {data?.workingFor.map((item) => (
            <Text key={item.id} style={{ color: theme.colors.text }}>
              Working for {item.ownerName} · {item.mode}
            </Text>
          ))}
          <Button
            title={report ? 'Hide delegation report' : 'View delegation report'}
            variant="ghost"
            onPress={() => setReport(!report)}
          />
          {report && data ? (
            <>
              {data.work.length === 0 ? (
                <AppText variant="subhead" tone="muted">
                  No delegated parcel work recorded.
                </AppText>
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
    </Card>
  );
}
