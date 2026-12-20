import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword, publicUser } from '../auth.js';

describe('server password hashing', () => {
  it('hashes with a unique salt and verifies the original password', () => {
    const a = hashPassword('secret123');
    const b = hashPassword('secret123');
    expect(a).not.toBe(b);
    expect(a.startsWith('scrypt$')).toBe(true);
    expect(verifyPassword('secret123', a)).toBe(true);
    expect(verifyPassword('wrong', a)).toBe(false);
  });

  it('rejects malformed hashes', () => {
    expect(verifyPassword('secret123', '')).toBe(false);
    expect(verifyPassword('secret123', 'plain-text')).toBe(false);
    expect(verifyPassword('secret123', 'scrypt$salt$')).toBe(false);
  });
});

describe('publicUser', () => {
  it('never exposes password hashes', () => {
    const safe = publicUser({
      id: 'u1',
      name: 'Test',
      password_hash: 'scrypt$salt$hash',
      password: 'legacy',
      isBlocked: 1,
      customItems: '[{"id":"x"}]'
    });
    expect(safe.password_hash).toBeUndefined();
    expect(safe.password).toBeUndefined();
    expect(safe.isBlocked).toBe(true);
    expect(safe.customItems).toEqual([{ id: 'x' }]);
  });
});
