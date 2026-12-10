import { apiRequest } from '@mobile/lib/api';

export async function forgotPassword(email: string): Promise<void> {
  await apiRequest<{ success: boolean }>({
    path: '/auth/forgot-password',
    method: 'POST',
    body: { email },
  });
}

export async function resetPassword(email: string, otp: string, password: string): Promise<void> {
  await apiRequest<{ success: boolean }>({
    path: '/auth/reset-password',
    method: 'POST',
    body: { email, otp, password },
  });
}

export async function setPassword(email: string, otp: string, password: string): Promise<void> {
  await apiRequest<{ success: boolean }>({
    path: '/auth/set-password',
    method: 'POST',
    body: { email, otp, password },
  });
}

export async function changePassword(
  accessToken: string,
  oldPassword: string,
  newPassword: string,
): Promise<void> {
  await apiRequest<{ success: boolean }>({
    path: '/auth/change-password',
    method: 'POST',
    token: accessToken,
    body: { oldPassword, newPassword },
  });
}
