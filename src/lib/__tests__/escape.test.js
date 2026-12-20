import { describe, it, expect } from 'vitest';
import {
  escapeHtml,
  jsArg,
  safeUrl,
  safePhone,
  num,
  rupees,
  cssToken,
  safeArray,
  encodeParam
} from '../escape.js';

describe('escapeHtml', () => {
  it('escapes all HTML metacharacters', () => {
    expect(escapeHtml(`<img src=x onerror="alert('x')">&`)).toBe(
      '&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;'
    );
  });

  it('handles null and undefined', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });
});

describe('jsArg', () => {
  it('produces an HTML-safe quoted JS string', () => {
    const out = jsArg(`'); alert(1);//`);
    expect(out).not.toContain("'");
    expect(out).toContain('&quot;');
    expect(out).not.toContain('<');
  });
});

describe('safeUrl', () => {
  it('allows http(s) and relative urls', () => {
    expect(safeUrl('https://example.com/a.png')).toBe('https://example.com/a.png');
    expect(safeUrl('/images/pet.png')).toBe('/images/pet.png');
  });

  it('blocks javascript: and data: urls', () => {
    expect(safeUrl('javascript:alert(1)', 'fallback.png')).toBe('fallback.png');
    expect(safeUrl('data:text/html,<script>alert(1)</script>')).toBe('');
  });

  it('escapes quotes in allowed urls', () => {
    expect(safeUrl('https://example.com/?a="b"')).not.toContain('"');
  });
});

describe('safePhone', () => {
  it('keeps only digits and caps length', () => {
    expect(safePhone('+91 (98765) 43210')).toBe('919876543210');
    expect(safePhone('abc')).toBe('');
    expect(safePhone('1'.repeat(30)).length).toBe(15);
  });
});

describe('number helpers', () => {
  it('num falls back for invalid input', () => {
    expect(num('42')).toBe(42);
    expect(num('abc', 7)).toBe(7);
    expect(num(Infinity, 3)).toBe(3);
  });

  it('rupees formats safely', () => {
    expect(rupees(1500)).toBe('₹1,500');
    expect(rupees('bad')).toBe('₹0');
  });
});

describe('cssToken', () => {
  it('strips unsafe class characters', () => {
    expect(cssToken('Clothing" onclick="x')).toBe('Clothingonclickx');
  });
});

describe('safeArray', () => {
  it('parses JSON arrays and comma separated strings', () => {
    expect(safeArray('[1,2]')).toEqual([1, 2]);
    expect(safeArray('a, b, c')).toEqual(['a', 'b', 'c']);
    expect(safeArray(['x'])).toEqual(['x']);
    expect(safeArray(null)).toEqual([]);
  });
});

describe('encodeParam', () => {
  it('encodes apostrophes as well as standard characters', () => {
    expect(encodeParam("a'b&c")).toBe('a%27b%26c');
  });
});
