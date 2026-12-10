import { describe, expect, it } from 'bun:test';
import { workSectionsFor } from './work-menu';

describe('workSectionsFor', () => {
  it('gives nothing without work permissions', () => {
    expect(workSectionsFor([])).toEqual([]);
  });

  it('lists only what the permissions allow, keeping the side-menu screens', () => {
    const sections = workSectionsFor(['CanReadRiderCurrentParcels', 'CanReadRiderHistory']);
    expect(sections.map((section) => section.title)).toEqual(['Delivery']);
    expect(sections[0]?.items.map((item) => item.screen)).toEqual([
      'Rider',
      'RiderAssigned',
      'RiderHistory',
    ]);
  });

  it('opens booking with the payment side', () => {
    const bookings = workSectionsFor(['CanCreateBookingWithParcels']).find(
      (section) => section.title === 'Bookings',
    );
    expect(bookings?.items.find((item) => item.key === 'create-paid')?.params).toEqual({
      payment: 'sender',
    });
  });
});
