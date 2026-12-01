export function portraitStickerDestinationSize(value?: string | null) {
  const length = value?.trim().length ?? 0;
  if (length > 22) return '3.45mm';
  if (length > 10) return '4.5mm';
  return '6.1mm';
}

export function portraitStickerContactSize(value?: string | null) {
  const length = value?.trim().length ?? 0;
  if (length > 45) return '2.45mm';
  if (length > 22) return '2.95mm';
  return '3.1mm';
}

export function portraitStickerDescriptionSize(value?: string | null) {
  const text = value?.trim() ?? '';
  if (text.length <= 65) return '3.5mm';
  // Leave more room for dense descriptions, which wrap sooner at the same character count.
  const width = text.length + (text.match(/[A-HJ-Zmw@%&\u0100-\u{10ffff}]/gu)?.length ?? 0);
  if (width > 360) return '1.95mm';
  if (width > 300) return '2.4mm';
  if (width > 270) return '2.65mm';
  return '3mm';
}

export function portraitStickerPhoneLines(value?: string | null) {
  const numbers = (value ?? '')
    .split(' / ')
    .map((number) => number.trim())
    .filter(Boolean);
  return numbers.length ? numbers : ['-'];
}
