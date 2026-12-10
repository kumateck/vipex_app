const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

/** A readable join code such as `kfr-7wqp-m3x` (about 49 bits; links are not the only guard). */
export function newJoinCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const chars = [...bytes].map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]);
  return `${chars.slice(0, 3).join('')}-${chars.slice(3, 7).join('')}-${chars.slice(7).join('')}`;
}

/** A 256-bit URL-safe secret for guest invite links and lobby requests. */
export function createSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Buffer.from(bytes).toString('base64url');
}

const JOIN_CODE_PATTERN = /^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/;

export function isJoinCode(value: string): boolean {
  return JOIN_CODE_PATTERN.test(value);
}
