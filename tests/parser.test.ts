import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTable, parseHeaderLines, parseSetCookie, toJsonl } from '../src/parser.ts';

test('parses core attributes', () => {
  const cookie = parseSetCookie('sid=abc123; Path=/app; Domain=shop.test; Expires=Wed, 21 Oct 2015 07:28:00 GMT; Secure; HttpOnly; SameSite=Lax; Partitioned; Priority=High; Max-Age=3600');
  assert.equal(cookie.name, 'sid');
  assert.equal(cookie.value, 'abc123');
  assert.equal(cookie.path, '/app');
  assert.equal(cookie.domain, 'shop.test');
  assert.equal(cookie.expires, '2015-10-21T07:28:00.000Z');
  assert.equal(cookie.maxAge, 3600);
  assert.equal(cookie.secure, true);
  assert.equal(cookie.httpOnly, true);
  assert.equal(cookie.sameSite, 'Lax');
  assert.equal(cookie.partitioned, true);
  assert.equal(cookie.priority, 'High');
});

test('strips prefix and unquotes value', () => {
  const cookie = parseSetCookie('Set-Cookie: theme="dark"; Path=/; SameSite=None; Secure');
  assert.equal(cookie.name, 'theme');
  assert.equal(cookie.value, 'dark');
  assert.equal(cookie.path, '/');
  assert.equal(cookie.sameSite, 'None');
});

test('keeps invalid expiry text', () => {
  const cookie = parseSetCookie('a=b; Expires=not-a-date');
  assert.equal(cookie.expires, 'not-a-date');
});

test('rejects malformed lines', () => {
  assert.throws(() => parseSetCookie('secure'), /expected name=value/);
});

test('formats a table with flags', () => {
  const table = formatTable([parseSetCookie('sid=abc; Path=/; Secure; HttpOnly')]);
  assert.match(table, /NAME/);
  assert.match(table, /sid/);
  assert.match(table, /secure, httpOnly/);
});

test('emits jsonl and line errors', () => {
  const records = parseHeaderLines(['a=1; Secure', '', 'b=2; Max-Age=60']);
  assert.equal(records.length, 2);
  const jsonl = toJsonl(records);
  assert.equal(jsonl.trim().split('\n').length, 2);
  assert.throws(() => parseHeaderLines(['a=1', 'bad']), /line 2: expected name=value/);
});
