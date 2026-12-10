import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { AppTabs } from '../tab-bar/app-tabs';
import OperationsTabScreen from '../../../../../app/(app)/(tabs)/operations';
import ParcelCreateOtherScreen from '../../../../../app/(app)/parcel-create-other';
import ParcelCreateScreen from '../../../../../app/(app)/parcel-create';
import SuperSearchScreen from '../../../../../app/(app)/super-search';
import QueueScreen from '../../../../../app/(app)/queue';
import ReceiveScanScreen from '../../../../../app/(app)/receive';
import RiderScreen from '../../../../../app/(app)/rider';
import RiderAssignedScreen from '../../../../../app/(app)/rider-assigned';
import RiderHistoryScreen from '../../../../../app/(app)/rider-history';
import ChangePasswordScreen from '../../../../../app/(app)/change-password';
import CashierSalesReportScreen from '../../../../../app/(app)/cashier-sales-report';
import SuperSearchRecordDetailsScreen from '../../../../../app/(app)/super-search/[parcelId]';
import ReceiveProcessParcelScreen from '../../../../../app/(app)/receive-process/[parcelId]';
import MobileCommunicationThreadPage from '../../../../../app/(app)/communication/thread/[threadId]';
import MobileVoiceChannelScreen from '../../../../../app/(app)/communication/voice/[channelId]';
import MobileMeetingDetailPage from '../../../../../app/(app)/communication/meeting/[meetingId]';
import MobileMeetingPage from '../../../../../app/(app)/communication/meet/[code]';
import ReceiveConsignmentsScreen from '../../../../../app/(app)/receive-consignments';
import ReceiveConsignmentSessionScreen from '../../../../../app/(app)/receive-consignment/[consignmentId]';
import SelfServiceAgentScreen from '../../../../../app/(app)/self-service';
import CallCenterFollowUpScreen from '../../../../../app/(app)/call-center-follow-up';
import CallCenterAssignmentNotesScreen from '../../../../../app/(app)/call-center-assignment';
import ShelfPickerNotesScreen from '../../../../../app/(app)/shelf-picker-update';
import ReceiveDiscrepanciesScreen from '../../../../../app/(app)/receive-discrepancies';
import DeliveryChangeReviewScreen from '../../../../../app/(app)/delivery-change-reviews';
import MobileCustomerDirectoryScreen from '../../../../../app/(app)/customers';
import OfficePickupScreen from '../../../../../app/(app)/office-pickup';

import ReceiverSignaturesScreen from '../../../../../app/(app)/receiver-signatures';
import ReceiverCashierNotesScreen from '../../../../../app/(app)/receiver-cashier';

const Stack = createNativeStackNavigator();

/**
 * Every signed-in screen: the tabs first, work screens pushed on top with a back button.
 * (Replaces the side drawer; its menu now lives in the Work and Me tabs.)
 */
export function AppStack() {
  const { theme } = useAppearance();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.bgElevated },
        headerTintColor: theme.colors.text,
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        // Pages show their own title in the content (as they did under the drawer).
        headerTitle: '',
        contentStyle: { backgroundColor: theme.colors.bg },
      }}
    >
      <Stack.Screen
        name="AppTabs"
        component={AppTabs}
        options={{ title: 'Dashboard', headerShown: false }}
      />
      <Stack.Screen
        name="Operations"
        component={OperationsTabScreen}
        options={{ title: 'Operations' }}
      />
      <Stack.Screen
        name="ParcelCreate"
        component={ParcelCreateScreen}
        options={{ title: 'Create Parcel', headerShown: false }}
      />
      <Stack.Screen
        name="ParcelCreateOther"
        component={ParcelCreateOtherScreen}
        options={{ title: 'Other Customer Booking', headerShown: false }}
      />
      <Stack.Screen
        name="SuperSearch"
        component={SuperSearchScreen}
        options={{ title: 'Super Search' }}
      />
      <Stack.Screen name="Queue" component={QueueScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="Receive"
        component={ReceiveScanScreen}
        options={{ title: 'Scan To Receive' }}
      />
      <Stack.Screen name="Rider" component={RiderScreen} options={{ title: 'Rider Operations' }} />
      <Stack.Screen
        name="RiderAssigned"
        component={RiderAssignedScreen}
        options={{ title: 'Assigned Deliveries', headerShown: false }}
      />
      <Stack.Screen
        name="RiderHistory"
        component={RiderHistoryScreen}
        options={{ title: 'Delivery History' }}
      />
      <Stack.Screen
        name="ChangePassword"
        component={ChangePasswordScreen}
        options={{ title: 'Change Password' }}
      />
      <Stack.Screen
        name="CashierSalesReport"
        component={CashierSalesReportScreen}
        options={{ title: 'Cashier Sales Report', headerShown: false }}
      />
      <Stack.Screen
        name="SuperSearchRecord"
        component={SuperSearchRecordDetailsScreen}
        options={{ title: 'Parcel Details', headerShown: false }}
      />
      <Stack.Screen
        name="ReceiveProcess"
        component={ReceiveProcessParcelScreen}
        options={{ title: 'Process Parcel' }}
      />
      <Stack.Screen
        name="ReceiveConsignments"
        component={ReceiveConsignmentsScreen}
        options={{ title: 'Receive Consignments' }}
      />
      <Stack.Screen
        name="ReceiveConsignment"
        component={ReceiveConsignmentSessionScreen}
        options={{ title: 'Receive Consignment' }}
      />
      <Stack.Screen
        name="SelfService"
        component={SelfServiceAgentScreen}
        options={{ title: 'Self-Service Bookings' }}
      />
      <Stack.Screen
        name="CallCenterFollowUp"
        component={CallCenterFollowUpScreen}
        options={{ title: 'Call Center Follow-up' }}
      />
      <Stack.Screen
        name="CallCenterAssignmentNotes"
        component={CallCenterAssignmentNotesScreen}
        options={{ title: 'Call Center Assignment' }}
      />
      <Stack.Screen
        name="ShelfPickerNotes"
        component={ShelfPickerNotesScreen}
        options={{ title: 'Shelf Picker Update' }}
      />
      <Stack.Screen
        name="ReceiveDiscrepancies"
        component={ReceiveDiscrepanciesScreen}
        options={{ title: 'Receiving Discrepancies' }}
      />
      <Stack.Screen
        name="DeliveryChangeReviews"
        component={DeliveryChangeReviewScreen}
        options={{ title: 'Delivery Change Reviews' }}
      />
      <Stack.Screen
        name="Customers"
        component={MobileCustomerDirectoryScreen}
        options={{ title: 'Customers' }}
      />
      <Stack.Screen
        name="ReceiverCashierNotes"
        component={ReceiverCashierNotesScreen}
        options={{ title: 'Receiver Cashier' }}
      />
      <Stack.Screen
        name="ReceiverSignatures"
        component={ReceiverSignaturesScreen}
        options={{ title: 'Receiver Signatures' }}
      />
      <Stack.Screen
        name="OfficePickup"
        component={OfficePickupScreen}
        options={{ title: 'Waiting for Pickup' }}
      />
      <Stack.Screen
        name="CommunicationThread"
        component={MobileCommunicationThreadPage}
        options={{ title: 'Chat Thread', headerShown: false }}
      />
      <Stack.Screen
        name="VoiceChannel"
        component={MobileVoiceChannelScreen}
        options={{ title: 'Voice Channel', headerShown: false }}
      />
      <Stack.Screen
        name="MeetingDetail"
        component={MobileMeetingDetailPage}
        options={{ title: 'Meeting', headerShown: false }}
      />
      <Stack.Screen
        name="Meeting"
        component={MobileMeetingPage}
        options={{
          title: 'Meeting room',
          headerShown: false,

          gestureEnabled: false,
        }}
      />
    </Stack.Navigator>
  );
}
