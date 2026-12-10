import { describe, expect, it } from 'bun:test';
import { initialsOf, toneIndexOf } from './avatar-utils';

describe('avatar utils', () => {
  it('takes first and last initials', () => {
    expect(initialsOf('Ama Mensah')).toBe('AM');
    expect(initialsOf('  kofi  ')).toBe('K');
    expect(initialsOf('Esi Ama Owusu')).toBe('EO');
    expect(initialsOf('')).toBe('?');
  });

  it('gives a name the same tone every time, within range', () => {
    expect(toneIndexOf('Ama Mensah', 6)).toBe(toneIndexOf('Ama Mensah', 6));
    expect(toneIndexOf('Ama Mensah', 6)).toBeLessThan(6);
    expect(toneIndexOf('x', 0)).toBe(0);
  });

  it('initials skip bracketed notes and symbols', () => {
    expect(initialsOf('Kofi Boateng (QA)')).toBe('KB');
    expect(initialsOf('Esi Owusu [Accra]')).toBe('EO');
    expect(initialsOf('(QA) Ama')).toBe('A');
    expect(initialsOf('- Kwame')).toBe('K');
    expect(initialsOf('()')).toBe('?');
  });
});
