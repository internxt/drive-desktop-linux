import { getSyncCheckpoint } from './get-sync-checkpoint';

describe('get-sync-checkpoint', () => {
  it('should return the last updated date rewound six hours', () => {
    // When
    const checkpoint = getSyncCheckpoint({ updatedAt: '2026-01-01T12:00:00.000Z' });
    // Then
    expect(checkpoint).toStrictEqual(new Date('2026-01-01T06:00:00.000Z'));
  });
});
