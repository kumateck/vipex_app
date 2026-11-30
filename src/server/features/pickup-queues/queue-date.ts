/** Ghana's operational day starts at midnight UTC. */
export function getPickupQueueDate(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function formatPickupQueueCode(paymentBucket: 'SP' | 'TP', date: Date, serial: number) {
  const prefix = paymentBucket === 'SP' ? 'P' : 'T';
  const day = getPickupQueueDate(date).toISOString().slice(5, 10);
  return `${prefix}-${day}-${String(serial).padStart(3, '0')}`;
}
