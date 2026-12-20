import { describe, it, expect } from 'vitest';
import crypto from 'node:crypto';
import { sha256, hashPassword } from '../hash.js';

function nodeSha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

describe('sha256', () => {
  it.each(['', 'abc', 'pawcare:password123', '🐾'.repeat(100), 'x'.repeat(1000)])(
    'matches Node crypto for %j',
    (input) => {
      expect(sha256(input)).toBe(nodeSha256(input));
    }
  );

  it('hashPassword matches the precomputed demo hash format', () => {
    const expected = nodeSha256('pawcare:password123');
    expect(hashPassword('password123')).toBe(expected);
  });
});
