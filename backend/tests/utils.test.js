const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeUrl, parseConfig, parseId } = require('../routes/api/utils');

test('normalizeUrl formats routes consistently', () => {
  assert.equal(normalizeUrl(''), '/');
  assert.equal(normalizeUrl('/'), '/');
  assert.equal(normalizeUrl('sobre'), '/sobre');
  assert.equal(normalizeUrl('/sobre/'), '/sobre');
  assert.equal(normalizeUrl('///blog//post/?a=1#top'), '/blog/post');
  assert.equal(normalizeUrl(123), null);
});

test('parseConfig handles null, strings, invalid JSON, and objects', () => {
  assert.deepEqual(parseConfig(null), {});
  assert.deepEqual(parseConfig('{"color":"#000"}'), { color: '#000' });
  assert.deepEqual(parseConfig('not-json'), {});
  assert.deepEqual(parseConfig({ fontSize: 16 }), { fontSize: 16 });
});

test('parseId accepts positive integers and rejects invalid values', () => {
  assert.equal(parseId('42'), 42);
  assert.equal(parseId(1), 1);
  assert.throws(() => parseId(0), { status: 400 });
  assert.throws(() => parseId(-5), { status: 400 });
  assert.throws(() => parseId('abc'), { status: 400 });
  assert.throws(() => parseId(1.5, 'page_id'), { message: 'Invalid page_id' });
});
