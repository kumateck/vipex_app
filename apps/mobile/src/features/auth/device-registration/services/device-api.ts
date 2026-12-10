import { apiRequest } from '@mobile/lib/api';
import {
  getMobileDeviceMetadata,
  loadDeviceCredential,
  saveDeviceCredential,
  type DeviceStatus,
} from '@mobile/lib/device-registration';

export async function registerMobileDevice(email: string, password: string) {
  if (await loadDeviceCredential()) return getMobileDeviceStatus();
  const result = await apiRequest<{ id: string; secret: string; status: DeviceStatus }>({
    path: '/auth/devices/register',
    method: 'POST',
    body: { email, password, ...getMobileDeviceMetadata() },
  });
  await saveDeviceCredential({ id: result.id, secret: result.secret });
  return result.status;
}

export async function getMobileDeviceStatus(): Promise<DeviceStatus | null> {
  if (!(await loadDeviceCredential())) return null;
  const result = await apiRequest<{ status: DeviceStatus }>({ path: '/auth/devices/status' });
  return result.status;
}

export async function getMobileDeviceAccess(accessToken: string): Promise<boolean> {
  const result = await apiRequest<{ required: boolean }>({
    path: '/auth/devices/access',
    token: accessToken,
  });
  return typeof result.required === 'boolean';
}
