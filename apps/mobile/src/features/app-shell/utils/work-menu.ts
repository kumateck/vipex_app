import {
  canCaptureReceiverSignature,
  canCompleteOfficePickup,
  canCreateParcelBooking,
  canUseTransitReceiveScan,
  canViewOperationsHub,
  canViewQueueScreen,
  canViewRiderCurrent,
  canViewRiderHistory,
  canViewSelfServiceBookings,
} from '@mobile/lib/permissions';

export type WorkItem = {
  key: string;
  label: string;
  icon: string;
  /** Screen name in the app stack. */
  screen: string;
  params?: Record<string, string>;
};

export type WorkSection = { title: string; items: WorkItem[] };

type Rule = WorkItem & { allowed: (permissions: readonly string[]) => boolean };

/** The work screens the side menu used to list, with the same permission checks. */
const SECTIONS: { title: string; rules: Rule[] }[] = [
  {
    title: 'Bookings',
    rules: [
      {
        key: 'create-paid',
        label: 'Create Paid',
        icon: 'cash-outline',
        screen: 'ParcelCreate',
        params: { payment: 'sender' },
        allowed: canCreateParcelBooking,
      },
      {
        key: 'create-tobepaid',
        label: 'Create TobePaid',
        icon: 'wallet-outline',
        screen: 'ParcelCreate',
        params: { payment: 'recipient' },
        allowed: canCreateParcelBooking,
      },
      {
        key: 'other-customer',
        label: 'Other Customer Booking',
        icon: 'people-outline',
        screen: 'ParcelCreateOther',
        allowed: canCreateParcelBooking,
      },
      {
        key: 'self-service',
        label: 'Self-Service Bookings',
        icon: 'document-text-outline',
        screen: 'SelfService',
        allowed: canViewSelfServiceBookings,
      },
    ],
  },
  {
    title: 'Branch',
    rules: [
      {
        key: 'operations',
        label: 'Operations Hub',
        icon: 'apps-outline',
        screen: 'Operations',
        allowed: canViewOperationsHub,
      },
      {
        key: 'queue',
        label: 'Queue Management',
        icon: 'ticket-outline',
        screen: 'Queue',
        allowed: canViewQueueScreen,
      },
      {
        key: 'office-pickup',
        label: 'Waiting for Pickup',
        icon: 'hand-left-outline',
        screen: 'OfficePickup',
        allowed: canCompleteOfficePickup,
      },
      {
        key: 'receiver-signatures',
        label: 'Receiver Signatures',
        icon: 'create-outline',
        screen: 'ReceiverSignatures',
        allowed: canCaptureReceiverSignature,
      },
      {
        key: 'receive',
        label: 'Scan To Receive',
        icon: 'qr-code-outline',
        screen: 'Receive',
        allowed: canUseTransitReceiveScan,
      },
    ],
  },
  {
    title: 'Delivery',
    rules: [
      {
        key: 'rider',
        label: 'Rider Operations',
        icon: 'bicycle-outline',
        screen: 'Rider',
        allowed: canViewRiderCurrent,
      },
      {
        key: 'rider-assigned',
        label: 'Assigned Deliveries',
        icon: 'navigate-outline',
        screen: 'RiderAssigned',
        allowed: canViewRiderCurrent,
      },
      {
        key: 'rider-history',
        label: 'Delivery History',
        icon: 'time-outline',
        screen: 'RiderHistory',
        allowed: canViewRiderHistory,
      },
    ],
  },
];

/** The sections this user may open; sections with nothing allowed are left out. */
export function workSectionsFor(permissions: readonly string[]): WorkSection[] {
  return SECTIONS.map((section) => ({
    title: section.title,
    items: section.rules
      .filter((rule) => rule.allowed(permissions))
      .map(({ allowed: _allowed, ...item }) => item),
  })).filter((section) => section.items.length > 0);
}
