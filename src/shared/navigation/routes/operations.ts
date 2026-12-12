import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const OPERATIONS_ROUTES: Route = {
  title: 'Operations',
  menu: [
    {
      title: 'Booking & Shipping',
      icon: 'PackagePlus',
      permissionKey: PermissionKeys.CanReadParcelSendingModule,
      items: [
        {
          title: 'Create Parcel',
          url: '/parcels/create',
          permissionKey: PermissionKeys.CanCreateBookingWithParcels,
        },
        {
          title: 'Other Customer Booking',
          url: '/parcels/create-other',
          permissionKey: PermissionKeys.CanCreateBookingWithParcels,
        },
        {
          title: 'Sender Payments',
          url: '/parcels/sender-payments',
          permissionKey: PermissionKeys.CanCreateSenderPayments,
        },
        {
          title: 'Self-Service Bookings',
          url: '/parcels/self-service',
          permissionKey: PermissionKeys.CanReadSelfServiceBookings,
        },
        {
          title: 'Charge Approvals',
          url: '/parcels/charge-approvals',
          permissionKey: PermissionKeys.CanApproveParcelCharge,
        },
        {
          title: 'Reconciliation Cases',
          url: '/parcels/reconciliation-cases',
          permissionKey: PermissionKeys.CanReadParcelReconciliation,
        },
        {
          title: 'Consignments',
          url: '/parcels/processed',
          permissionKey: PermissionKeys.CanReadConsignments,
        },
        {
          title: 'Previous Consignments',
          url: '/parcels/consignments/history',
          permissionKey: PermissionKeys.CanReadConsignmentsHistory,
        },
        {
          title: 'In Transit (Outgoing)',
          url: '/parcels/in-transit/outgoing',
          permissionKey: PermissionKeys.CanReadParcelOutgoing,
        },
      ],
    },
    {
      title: 'Storage Fee Clearance',
      icon: 'ClipboardCheck',
      items: [
        {
          title: 'Storage Fee Clearances',
          url: '/parcels/storage-clearances',
          permissionKey: PermissionKeys.CanReadParcelStorageClearances,
        },
        {
          title: 'Create Storage Clearance',
          url: '/parcels/storage-clearances/new',
          permissionKey: PermissionKeys.CanRequestParcelStorageClearance,
        },
        {
          title: 'Storage Clearance Approvals',
          url: '/parcels/storage-clearances/approvals',
          permissionKey: PermissionKeys.CanApproveParcelStorageClearance,
        },
        {
          title: 'Storage Clearance Execution',
          url: '/parcels/storage-clearances/execution',
          permissionKey: PermissionKeys.CanExecuteParcelStorageClearance,
        },
      ],
    },
    {
      title: 'Parcel Receiving',
      icon: 'PackageCheck',
      permissionKey: PermissionKeys.CanReadParcelReceivingModule,
      items: [
        {
          title: 'In Transit (Incoming)',
          url: '/parcels/in-transit/incoming',
          permissionKey: PermissionKeys.CanReadParcelIncoming,
        },
        {
          title: 'Discrepancies',
          url: '/parcels/discrepancies',
          permissionKey: PermissionKeys.CanReadParcelIncoming,
        },
        {
          title: 'Returns to Source',
          url: '/parcels/return-to-source',
          permissionKey: PermissionKeys.CanReadParcels,
        },
        {
          title: 'Scan to Receive',
          url: '/parcels/receive',
          permissionKey: PermissionKeys.CanReadParcelScan,
        },
      ],
    },
    {
      title: 'Call Center',
      icon: 'Search',
      items: [
        {
          title: 'Parcel Assignment',
          url: '/parcels/call-center-assignment',
          permissionKey: PermissionKeys.CanReadCallCenterAssignment,
        },
        {
          title: 'Call Outcomes',
          url: '/parcels/status',
          permissionKey: PermissionKeys.CanReadCallCenterParcelStatus,
        },
        {
          title: 'Address Collection',
          url: '/parcels/home-delivery/address',
          permissionKey: PermissionKeys.CanMarkDoorstepCalled,
        },
      ],
    },
    {
      title: 'Internal Transfers',
      icon: 'ArrowRightLeft',
      permissionKey: PermissionKeys.CanReadParcelInternalTransfers,
      items: [
        {
          title: 'Internal Transfer Create',
          url: '/parcels/internal-transfers',
          permissionKey: PermissionKeys.CanReadParcelInternalTransfers,
        },
        {
          title: 'Transfer Ack',
          url: '/parcels/internal-transfers/acknowledge',
          permissionKey: PermissionKeys.CanReadParcelInternalTransfers,
        },
        {
          title: 'Internal Transfer History',
          url: '/parcels/internal-transfers/history',
          permissionKey: PermissionKeys.CanReadParcelInternalTransfers,
        },
      ],
    },
    {
      title: 'Pickup & Collection',
      icon: 'ListChecks',
      items: [
        {
          title: 'Shelf Picker Update',
          url: '/parcels/shelf-picker-update',
          permissionKey: PermissionKeys.CanReadShelfPickerUpdate,
        },
        {
          title: 'Reassign Shelf Pickup',
          url: '/parcels/shelf-pickup-reassignment',
          permissionKey: PermissionKeys.CanUpdateParcelShelfPicker,
        },
        {
          title: 'Pickup Queue',
          url: '/parcels/pickup-queue',
          permissionKey: PermissionKeys.CanCreatePickupQueue,
        },
        {
          title: 'Queue Board (Sender)',
          url: '/parcels/pickup-queue/sender',
          permissionKey: PermissionKeys.CanReadSenderPickupQueue,
        },
        {
          title: 'Waiting for Pickup',
          url: '/parcels/waiting-pickup',
          permissionKey: PermissionKeys.CanCompleteOfficePickup,
        },
        {
          title: 'Queue Board (Receiver)',
          url: '/parcels/pickup-queue/receiver',
          permissionKey: PermissionKeys.CanReadReceiverPickupQueue,
        },
        {
          title: 'Receiver Cashier',
          url: '/parcels/receiver-cashier',
          permissionKey: PermissionKeys.CanCreateReceiverPayments,
        },
        {
          title: 'OTP Approvals',
          url: '/parcels/otp-approvals',
          permissionKey: PermissionKeys.CanAuthorizePickupWithoutOtp,
        },
        {
          title: 'Reverse Delivery Confirmation',
          url: '/parcels/delivery-reversal',
          permissionKey: PermissionKeys.CanReverseParcelDelivery,
        },
        {
          title: 'Parcel Financial Repair',
          url: '/parcels/financial-repair',
          permissionKey: PermissionKeys.CanRepairParcelFinancialState,
        },
        {
          title: 'Parcel Customer Corrections',
          url: '/parcels/customer-corrections',
          permissionKey: PermissionKeys.CanCorrectParcelCustomers,
        },
        {
          title: 'Aged & Uncollected',
          url: '/parcels/uncollected',
          permissionKey: PermissionKeys.CanViewReportParcelsUncollected,
        },
        {
          title: 'Received, Not Delivered',
          url: '/parcels/received-not-delivered',
          permissionKey: PermissionKeys.CanViewReportParcelsAging,
        },
      ],
    },
    {
      title: 'Last Mile Delivery',
      icon: 'Truck',
      items: [
        {
          title: 'Dispatch Parcels',
          url: '/parcels/home-delivery/dispatch',
          permissionKey: PermissionKeys.CanDispatchForDelivery,
        },
        {
          title: 'Rider Returns',
          url: '/parcels/home-delivery/returned',
          permissionKey: PermissionKeys.CanDispatchForDelivery,
        },
        {
          title: 'Rider Assigned',
          url: '/parcels/home-delivery/rider-assigned',
          permissionKey: PermissionKeys.CanDispatchForDelivery,
        },
        {
          title: 'Delivery Cashier',
          url: '/parcels/delivery-cashier',
          permissionKey: PermissionKeys.CanCompleteDoorstepDelivery,
        },
      ],
    },
    {
      title: 'Rider Workforce',
      icon: 'Bike',
      items: [
        {
          title: 'Current Deliveries',
          url: '/parcels/rider/current',
          permissionKey: PermissionKeys.CanReadRiderCurrentParcels,
        },
        {
          title: 'History',
          url: '/parcels/rider/history',
          permissionKey: PermissionKeys.CanReadRiderHistory,
        },
      ],
    },
    {
      title: 'Dispatch Optimization',
      url: '/dispatch-optimization',
      icon: 'Route',
    },
  ],
};
