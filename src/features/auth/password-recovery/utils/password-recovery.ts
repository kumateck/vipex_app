/** Link to another recovery page, carrying the typed email when there is one. */
export function withEmail(path: string, email: string) {
  return `${path}${email ? `?email=${encodeURIComponent(email)}` : ''}`;
}

/** API messages that mean the account is already active, so Set Password does not apply. */
const INVITE_ONLY_ERROR_PHRASES = [
  'User is not in invited state',
  'This OTP is for account setup. Please use Set Password.',
];

function readErrorMessage(error: unknown): string {
  if (!error || typeof error !== 'object') return '';
  const err = error as {
    message?: string;
    data?: { message?: string; error?: { message?: string } };
    error?: string;
  };
  if (typeof err.message === 'string') return err.message;
  if (typeof err.data?.message === 'string') return err.data.message;
  if (typeof err.data?.error?.message === 'string') return err.data.error.message;
  if (typeof err.error === 'string') return err.error;
  return '';
}

export function isAlreadyActiveError(error: unknown) {
  const message = readErrorMessage(error).toLowerCase();
  return INVITE_ONLY_ERROR_PHRASES.some((phrase) => message.includes(phrase.toLowerCase()));
}

export const OTP_LENGTH = 6;
