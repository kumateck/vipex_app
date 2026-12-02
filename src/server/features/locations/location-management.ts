import { and, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { branches, locations } from '@/db/schemas';
import { Conflict, NotFound } from '@/server/utils/http-error';
import {
  configureLocationPrefix,
  retireLocationPrefix,
  type PrefixActor,
} from '../booking-references';
import {
  createLocationRepo,
  findLocationByNameRepo,
  softDeleteLocationRepo,
  updateLocationRepo,
} from './repository';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Settings = {
  name?: string;
  telephone?: string | null;
  canSend?: boolean;
  canReceive?: boolean;
  usePickupQueue?: boolean;
};
type PrefixSettings = { locationCode?: string; migrateBookingPrefix?: boolean };

async function lockLocation(tx: Tx, companyId: string, id: string) {
  const [location] = await tx
    .select()
    .from(locations)
    .where(and(eq(locations.id, id), eq(locations.companyId, companyId)))
    .for('update');
  if (!location) throw NotFound('Location not found');
  return location;
}

export function createManagedLocation(
  actor: PrefixActor,
  input: Settings & PrefixSettings & { branchId: string; name: string },
) {
  return db.transaction(async (tx) => {
    const [branch] = await tx
      .select({ id: branches.id })
      .from(branches)
      .where(
        and(
          eq(branches.id, input.branchId),
          eq(branches.companyId, actor.companyId),
          eq(branches.isDeleted, false),
        ),
      );
    if (!branch) throw NotFound('Branch not found');

    const { locationCode, migrateBookingPrefix: _migration, ...settings } = input;
    const existing = await findLocationByNameRepo(branch.id, input.name, tx);
    if (existing && !existing.isDeleted)
      throw Conflict('Location name already exists for this branch');
    if (existing) {
      const locked = await lockLocation(tx, actor.companyId, existing.id);
      if (!locked.isDeleted) throw Conflict('Location name already exists for this branch');
    }
    const saved = existing
      ? await updateLocationRepo(existing.id, { ...settings, isDeleted: false }, tx)
      : await createLocationRepo(
          { ...settings, companyId: actor.companyId, createdBy: actor.actorId },
          tx,
        );
    if (!saved) throw Conflict('Could not save the location');
    await configureLocationPrefix(
      tx,
      { ...saved, companyId: actor.companyId, branchId: branch.id, name: input.name },
      actor,
      { code: locationCode },
    );
    return saved;
  });
}

export function updateManagedLocation(
  actor: PrefixActor,
  id: string,
  patch: Settings & PrefixSettings,
) {
  return db.transaction(async (tx) => {
    const location = await lockLocation(tx, actor.companyId, id);
    if (location.isDeleted) throw NotFound('Location not found');
    if (patch.name && patch.name !== location.name) {
      const duplicate = await findLocationByNameRepo(location.branchId, patch.name, tx);
      if (duplicate && duplicate.id !== id)
        throw Conflict('Location name already exists for this branch');
    }
    const { locationCode, migrateBookingPrefix, ...settings } = patch;
    if (locationCode || migrateBookingPrefix) {
      await configureLocationPrefix(tx, { ...location, name: patch.name ?? location.name }, actor, {
        code: locationCode,
        migrate: migrateBookingPrefix,
      });
    }
    if (Object.keys(settings).length) await updateLocationRepo(id, settings, tx);
    return { id };
  });
}

export function deleteManagedLocation(actor: PrefixActor, id: string) {
  return db.transaction(async (tx) => {
    const location = await lockLocation(tx, actor.companyId, id);
    if (location.isDeleted) throw NotFound('Location not found or already deleted');
    await retireLocationPrefix(tx, location, actor);
    await softDeleteLocationRepo(id, tx);
    return { success: true };
  });
}
