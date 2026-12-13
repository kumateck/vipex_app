import { useRef, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import { PermissionKeys } from '@/shared/permissions/constants';
import { assignCallCenterParcels, listAssignmentStaff, type AssignmentStaff } from '../services';

const NO_SELECTION: ReadonlySet<string> = new Set();

/** Assigns one parcel, or the ticked parcels on the current page, to a staff member. */
export function useCallCenterAssign(pageParcels: ParcelSearchRow[], onSaved: () => void) {
  const { session, withAuth } = useAuth();
  const canAssign = Boolean(
    session.user?.permissions?.includes(PermissionKeys.CanAssignCallCenterParcels),
  );
  const pending = useRef(false);
  const [selectedIds, setSelectedIds] = useState(NO_SELECTION);
  const [targets, setTargets] = useState<ParcelSearchRow[]>([]);
  const [staff, setStaff] = useState<AssignmentStaff[]>([]);
  const [staffId, setStaffId] = useState('');
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [staffError, setStaffError] = useState('');
  const [saving, setSaving] = useState(false);

  // Parcels that left the page (new search, page change, refresh) are never assigned unseen.
  const selected = pageParcels.filter((parcel) => selectedIds.has(parcel.id));
  const allSelected = pageParcels.length > 0 && selected.length === pageParcels.length;

  async function loadStaff() {
    setLoadingStaff(true);
    setStaffError('');
    try {
      setStaff(await withAuth(listAssignmentStaff));
    } catch (error) {
      setStaffError(getMobileErrorMessage(error, 'Unable to load staff'));
    } finally {
      setLoadingStaff(false);
    }
  }

  function open(parcels: ParcelSearchRow[]) {
    if (!parcels.length) return;
    setTargets(parcels);
    setStaffId(parcels.length === 1 ? (parcels[0]!.callCenterAssignedToUserId ?? '') : '');
    void loadStaff();
  }

  async function save() {
    if (!staffId || !targets.length || pending.current) return;
    pending.current = true;
    setSaving(true);
    try {
      const parcelIds = targets.map((parcel) => parcel.id);
      await withAuth((token) => assignCallCenterParcels(token, parcelIds, staffId));
      const name = staff.find((member) => member.id === staffId)?.fullname ?? 'staff';
      notifySuccess(
        targets.length === 1
          ? `${targets[0]!.bookingCode} assigned to ${name}`
          : `${targets.length} parcels assigned to ${name}`,
      );
      setTargets([]);
      setSelectedIds(NO_SELECTION);
      onSaved();
    } catch (error) {
      notifyError('Could not assign', getMobileErrorMessage(error, 'Try again.'));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return {
    canAssign,
    selectedIds,
    selectedCount: selected.length,
    allSelected,
    toggle: (id: string) =>
      setSelectedIds((current) => {
        const next = new Set(current);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
    toggleAll: () =>
      setSelectedIds(allSelected ? NO_SELECTION : new Set(pageParcels.map((parcel) => parcel.id))),
    openOne: (parcel: ParcelSearchRow) => open([parcel]),
    openSelected: () => open(selected),
    sheet: {
      targets,
      staff,
      staffId,
      setStaffId,
      loading: loadingStaff,
      error: staffError,
      saving,
      onRetry: () => void loadStaff(),
      onSave: () => void save(),
      onClose: () => {
        if (!pending.current) setTargets([]);
      },
    },
  };
}
