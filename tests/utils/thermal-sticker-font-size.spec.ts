import { describe, expect, test } from 'bun:test';
import {
  landscapePrimaryFontSize,
  landscapeReceiverNameFontSize,
} from '../../src/features/printing/components/templates/thermal-sticker-font-size.utils';

describe('landscape thermal sticker font sizes', () => {
  test('uses the landscape destination branch scale', () => {
    expect(landscapePrimaryFontSize('Accra')).toBe('5mm');
    expect(landscapePrimaryFontSize('A destination branch name')).toBe('4.1mm');
  });

  test('sizes landscape receiver names independently of the destination', () => {
    expect(landscapeReceiverNameFontSize('Michael Agyenim')).toBe('6mm');
    expect(landscapeReceiverNameFontSize('A receiver with a longer full name')).toBe('3.9mm');
  });
});
