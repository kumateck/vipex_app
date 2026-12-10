import { describe, expect, it } from 'bun:test';
import { BranchType } from '@/db/schemas/enums';
import {
  canInviteToGroup,
  groupScopeFromActor,
} from '@/server/features/communication/groups/group-thread-scope';
import {
  CALL_RING_DURATION_MS,
  isExpiredCallOffer,
  shouldActivateCallOnJoin,
} from '@/server/features/communication/calls/status';

const locationActor = {
  userId: 'local-staff',
  branchType: BranchType.AGENCY,
  branchId: 'kumasi',
  locationId: 'office-one',
};
const otherLocation = { ...locationActor, userId: 'other-office', locationId: 'office-two' };
const otherBranch = { ...otherLocation, userId: 'accra-staff', branchId: 'accra' };

describe('workplace group scope', () => {
  it('allows same-location colleagues and rejects members outside the location', () => {
    const group = groupScopeFromActor(locationActor);
    expect(canInviteToGroup(locationActor, { ...locationActor, userId: 'peer' }, group)).toBe(true);
    expect(canInviteToGroup(locationActor, otherLocation, group)).toBe(false);
  });

  it('limits branch-level invitations to the same branch', () => {
    const actor = { ...locationActor, locationId: null };
    const group = groupScopeFromActor(actor);
    expect(canInviteToGroup(actor, otherLocation, group)).toBe(true);
    expect(canInviteToGroup(actor, otherBranch, group)).toBe(false);
  });

  it('applies stored group scope even to head-office admins', () => {
    const headOffice = { ...locationActor, branchType: BranchType.HEADOFFICE };
    expect(canInviteToGroup(headOffice, otherBranch, groupScopeFromActor(headOffice))).toBe(true);
    expect(canInviteToGroup(headOffice, otherLocation, groupScopeFromActor(locationActor))).toBe(
      false,
    );
  });
});

describe('workplace call offer expiry', () => {
  const createdAt = '2026-12-06T11:00:00.000Z';
  const now = Date.parse(createdAt) + CALL_RING_DURATION_MS;
  const call = { status: 'ringing', createdAt, channelId: null };

  it('expires a ringing invitation at the configured deadline', () => {
    expect(isExpiredCallOffer(call, now - 1)).toBe(false);
    expect(isExpiredCallOffer(call, now)).toBe(true);
  });

  it('keeps ringing when only the caller joins', () => {
    const offer = { ...call, initiatorUserId: 'caller' };
    expect(shouldActivateCallOnJoin(offer, 'caller', now - 1)).toBe(false);
    expect(shouldActivateCallOnJoin(offer, 'recipient', now - 1)).toBe(true);
    expect(shouldActivateCallOnJoin(offer, 'recipient', now)).toBe(false);
    expect(shouldActivateCallOnJoin({ ...offer, channelId: 'voice' }, 'caller', now)).toBe(true);
  });

  it('leaves active calls and standing voice channels outside the ring timeout', () => {
    expect(isExpiredCallOffer({ ...call, status: 'active' }, now)).toBe(false);
    expect(isExpiredCallOffer({ ...call, channelId: 'channel' }, now)).toBe(false);
  });
});
