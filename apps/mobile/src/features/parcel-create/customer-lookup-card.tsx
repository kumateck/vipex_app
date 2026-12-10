import { customerTypeLabel } from '@/shared/customers/customer-types';
import { AppText, Button, Card, TextField } from '@mobile/components/ui/v2';
import { CustomerNameEditAction } from './components/customer-name-edit-action';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { isTenDigitPhone } from './use-customer-lookup';
import type { UseCustomerLookupResult } from './use-customer-lookup';

type CustomerLookupCardProps = {
  title: string;
  lookup: UseCustomerLookupResult;
};

export function CustomerLookupCard({ title, lookup }: CustomerLookupCardProps) {
  const { theme } = useAppearance();
  const canLookup = isTenDigitPhone(lookup.telephone);

  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <AppText variant="headline" style={styles.title}>
          {title}
        </AppText>
        <CustomerNameEditAction title={title} lookup={lookup} />
      </View>

      <AppText variant="footnote" weight="600" tone="muted">
        Telephone
      </AppText>
      <View style={styles.row}>
        <View style={styles.rowInput}>
          <TextField
            value={lookup.telephone}
            onChangeText={lookup.setTelephone}
            placeholder="0240000000"
            keyboardType="number-pad"
            maxLength={10}
          />
        </View>
        <Button
          title={lookup.isLookingUp ? 'Searching...' : 'Search again'}
          onPress={() => void lookup.lookup()}
          disabled={!canLookup || lookup.isLookingUp}
          variant="secondary"
        />
      </View>

      {canLookup && !lookup.hasLookedUp && !lookup.isLookingUp ? (
        <AppText variant="footnote" tone="subtle" style={styles.helper}>
          Customer lookup starts automatically.
        </AppText>
      ) : null}

      {lookup.hasLookedUp && lookup.matches.length > 0 ? (
        <View style={styles.matches}>
          <AppText variant="footnote" weight="600" tone="muted">
            Matching customers
          </AppText>
          {lookup.matches.map((match) => {
            const selected = match.id === lookup.customerId;
            return (
              <Pressable
                key={match.id}
                onPress={() => lookup.selectMatch(match)}
                style={[
                  styles.matchOption,
                  {
                    borderColor: selected ? theme.colors.primary : theme.colors.border,
                    backgroundColor: selected ? `${theme.colors.primary}14` : 'transparent',
                  },
                ]}
              >
                <AppText variant="body" style={styles.matchName}>
                  {match.fullname}
                  {lookup.nonIndividualOnly
                    ? ` · ${customerTypeLabel(match.customerType ?? -1)}`
                    : ''}
                </AppText>
                <AppText variant="footnote" tone="subtle" style={styles.matchPhone}>
                  {match.telephone}
                  {match.telephone2 ? ` / ${match.telephone2}` : ''}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {lookup.hasLookedUp && lookup.matches.length === 0 ? (
        <AppText variant="footnote" tone="subtle" style={styles.helper}>
          {lookup.nonIndividualOnly
            ? 'No eligible sender found. Check the number or set up the sender in Customer Management.'
            : 'No match found. A new customer will be created.'}
        </AppText>
      ) : null}

      {lookup.hasLookedUp && (!lookup.nonIndividualOnly || lookup.isExistingCustomer) ? (
        <>
          <TextField
            label="Full name"
            value={lookup.fullname}
            onChangeText={lookup.setFullname}
            editable={!lookup.isExistingCustomer}
            placeholder="Enter full name"
          />

          <TextField
            label="Telephone 2 (optional)"
            value={lookup.telephone2}
            onChangeText={lookup.setTelephone2}
            editable={!lookup.isExistingCustomer}
            placeholder="0240000001"
            keyboardType="number-pad"
            maxLength={10}
          />
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { ...mobileTextStyles.headline },
  row: { flexDirection: 'row', gap: mobileSpacing.sm, alignItems: 'flex-start' },
  rowInput: { flex: 1 },
  matches: { gap: mobileSpacing.xs },
  matchOption: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: mobileRadius.md,
    paddingHorizontal: mobileSpacing.md,
    paddingVertical: mobileSpacing.sm,
    gap: 2,
  },
  matchName: { ...mobileTextStyles.body, fontWeight: '600' },
  matchPhone: { ...mobileTextStyles.footnote },
  helper: { ...mobileTextStyles.footnote },
});
