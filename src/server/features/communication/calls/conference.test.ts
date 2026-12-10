import { describe, expect, it } from 'bun:test';
import { conferenceTitle } from './conference';

describe('conferenceTitle', () => {
  it('names up to three colleagues by first name and counts the rest', () => {
    expect(conferenceTitle(['Ama Mensah'])).toBe('Call with Ama');
    expect(conferenceTitle(['Ama Mensah', 'Kofi Boateng', 'Yaw Owusu'])).toBe(
      'Call with Ama, Kofi, Yaw',
    );
    expect(conferenceTitle(['Ama', 'Kofi', 'Yaw', 'Esi', null])).toBe(
      'Call with Ama, Kofi, Yaw +2',
    );
  });
});
