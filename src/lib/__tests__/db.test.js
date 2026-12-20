import { describe, it, expect } from 'vitest';
import { calculateOrderTotals, mergeById } from '../../db.js';

describe('calculateOrderTotals', () => {
  it('computes subtotal, 10% rounded discount and total', () => {
    const totals = calculateOrderTotals([
      { price: 499, quantity: 2 },
      { price: 100, quantity: 1 }
    ]);
    expect(totals).toEqual({ subtotal: 1098, discount: 110, total: 988 });
  });

  it('handles empty and malformed carts', () => {
    expect(calculateOrderTotals([])).toEqual({ subtotal: 0, discount: 0, total: 0 });
    expect(calculateOrderTotals([{ price: 'oops', quantity: 3 }])).toEqual({
      subtotal: 0,
      discount: 0,
      total: 0
    });
  });
});

describe('mergeById', () => {
  it('keeps the newer record by updatedAt and adds new rows', () => {
    const local = [
      { id: 'a', name: 'local-old', updatedAt: '2024-01-01T00:00:00.000Z' },
      { id: 'b', name: 'local-new', updatedAt: '2024-02-01T00:00:00.000Z' }
    ];
    const remote = [
      { id: 'a', name: 'remote-new', updatedAt: '2024-03-01T00:00:00.000Z' },
      { id: 'b', name: 'remote-old', updatedAt: '2024-01-15T00:00:00.000Z' },
      { id: 'c', name: 'remote-only', updatedAt: '2024-01-01T00:00:00.000Z' }
    ];
    const merged = mergeById(local, remote).sort((x, y) => x.id.localeCompare(y.id));
    expect(merged).toEqual([
      { id: 'a', name: 'remote-new', updatedAt: '2024-03-01T00:00:00.000Z' },
      { id: 'b', name: 'local-new', updatedAt: '2024-02-01T00:00:00.000Z' },
      { id: 'c', name: 'remote-only', updatedAt: '2024-01-01T00:00:00.000Z' }
    ]);
  });

  it('handles missing lists', () => {
    expect(mergeById(null, null)).toEqual([]);
    expect(mergeById([], [{ id: 'x' }])).toEqual([{ id: 'x' }]);
  });
});
