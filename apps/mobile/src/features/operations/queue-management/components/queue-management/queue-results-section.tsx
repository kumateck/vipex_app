import { StyleSheet, Text, View } from 'react-native';
import { AppButton, AppSkeletonCard } from '@mobile/components/ui';
import { ParcelCard } from '@mobile/components/courier';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { isQueueDateToday } from '../../utils';
import { QueueEmptyState } from './queue-empty-state';

type QueueResultsSectionProps = {
  canSearch: boolean;
  hasSearch: boolean;
  loading: boolean;
  rows: ParcelSearchRow[];
  onSelect: (parcel: ParcelSearchRow) => void;
  canIssueTicket: boolean;
  getIssuedCode: (parcelId: string) => string | undefined;
  isIssuing: (parcelId: string) => boolean;
  onIssue: (parcel: ParcelSearchRow) => void;
  onOpenTicket: (parcelId: string) => void;
};

export function QueueResultsSection(props: QueueResultsSectionProps) {
  const { theme } = useAppearance();
  return (
    <View style={styles.section}>
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Search results</Text>
        {props.hasSearch && !props.loading ? (
          <Text style={[styles.count, { color: theme.colors.textSubtle }]}>
            {props.rows.length}
          </Text>
        ) : null}
      </View>
      {!props.canSearch ? (
        <QueueEmptyState
          icon="lock-closed-outline"
          message="You do not have permission to view parcel search results."
        />
      ) : props.loading ? (
        <View style={styles.list}>
          <AppSkeletonCard lines={4} />
          <AppSkeletonCard lines={4} />
        </View>
      ) : !props.hasSearch ? (
        <QueueEmptyState
          icon="search-outline"
          message="Enter a booking code, customer name, or phone number to begin."
        />
      ) : props.rows.length === 0 ? (
        <QueueEmptyState
          icon="file-tray-outline"
          message="No matching parcels were found. Try another search term."
        />
      ) : (
        <View style={styles.list}>
          {props.rows.map((parcel) => {
            const issuedCode = props.getIssuedCode(parcel.id);
            const existingCode = isQueueDateToday(parcel.pickupQueueDate, parcel.pickupQueuedAt)
              ? parcel.pickupQueueCode
              : undefined;
            const canIssue =
              props.canIssueTicket &&
              parcel.pickupQueueEnabled === true &&
              !issuedCode &&
              !existingCode;
            return (
              <ParcelCard
                key={parcel.id}
                parcel={parcel}
                onPress={() => props.onSelect(parcel)}
                actionLabel="View details"
              >
                {issuedCode ? (
                  <AppButton
                    title={`View ticket ${issuedCode}`}
                    variant="secondary"
                    onPress={() => props.onOpenTicket(parcel.id)}
                  />
                ) : canIssue ? (
                  <AppButton
                    title="Issue queue ticket"
                    loading={props.isIssuing(parcel.id)}
                    disabled={props.isIssuing(parcel.id)}
                    onPress={() => props.onIssue(parcel)}
                  />
                ) : null}
              </ParcelCard>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: mobileSpacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...mobileTextStyles.title3 },
  count: { ...mobileTextStyles.footnote, fontWeight: '700' },
  list: { gap: mobileSpacing.sm + 2 },
});
