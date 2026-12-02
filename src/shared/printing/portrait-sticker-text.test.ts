import { describe, expect, test } from 'bun:test';
import {
  portraitStickerContactSize,
  portraitStickerDescriptionSize,
  portraitStickerDestinationSize,
  portraitStickerPhoneClassName,
  portraitStickerPhoneLines,
  portraitStickerReceiverNameSize,
} from './portrait-sticker-text';

describe('portrait sticker text', () => {
  test('uses compact type for dense descriptions and long names', () => {
    expect(portraitStickerDescriptionSize('1 sealed carton of assorted clothing')).toBe('3.5mm');
    expect(portraitStickerDescriptionSize('W'.repeat(255))).toBe('1.95mm');
    expect(portraitStickerDescriptionSize('襪'.repeat(255))).toBe('1.95mm');
    expect(portraitStickerContactSize('Nana Akosua Owusu Mensah')).toBe('2.95mm');
    expect(portraitStickerDestinationSize('Accra Circle VIP Terminal')).toBe('3.45mm');
  });

  test('enlarges receiver names and keeps room for long names and phone values', () => {
    expect(portraitStickerReceiverNameSize('Afia Mensah')).toBe('7.4mm');
    expect(portraitStickerReceiverNameSize('Nana Akosua Owusu Mensah Appiah')).toBe('6.6mm');
    expect(portraitStickerReceiverNameSize('W'.repeat(255))).toBe('4.2mm');
    expect(portraitStickerPhoneClassName('0000000001')).toBeUndefined();
    expect(portraitStickerPhoneClassName('000 000 0001')).toBe('vpx-sticker-phone-formatted');
    expect(portraitStickerPhoneClassName('1'.repeat(30))).toBe('vpx-sticker-phone-long');
  });

  test('stacks both telephone numbers and supplies a placeholder for missing numbers', () => {
    expect(portraitStickerPhoneLines(' 0200000000 / 0240000000 ')).toEqual([
      '0200000000',
      '0240000000',
    ]);
    expect(portraitStickerPhoneLines(' ')).toEqual(['-']);
  });
});
