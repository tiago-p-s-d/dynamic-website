const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateIdentifier,
  toPhysicalTableName,
  validateColumns,
  hashPassword,
  verifyPassword,
  sanitizeRow,
} = require('../src/runtime/schemaValidator');

test('validateIdentifier and toPhysicalTableName prevent SQL injection and prefix collisions', () => {
  assert.equal(validateIdentifier('Users '), 'users');
  assert.equal(toPhysicalTableName('users'), 'app_users');

  assert.throws(() => validateIdentifier('users; DROP TABLE pages;--'), { status: 400 });
  assert.throws(() => validateIdentifier('123bad'), { status: 400 });
  assert.throws(() => toPhysicalTableName('app_users'), { status: 400 });
});

test('validateColumns validates types, reserved names, and duplicates', () => {
  const cols = validateColumns([
    { name: 'email', type: 'string', unique: true },
    { name: 'password', type: 'password' },
    { name: 'age', type: 'integer', nullable: true },
  ]);
  assert.equal(cols.length, 3);
  assert.equal(cols[0].unique, true);
  assert.equal(cols[2].nullable, true);

  assert.throws(() => validateColumns([]), { status: 400 });
  assert.throws(() => validateColumns([{ name: 'id', type: 'integer' }]), { status: 400 });
  assert.throws(() => validateColumns([{ name: 'email', type: 'string' }, { name: 'email', type: 'text' }]), { status: 400 });
  assert.throws(() => validateColumns([{ name: 'x', type: 'drop_table' }]), { status: 400 });
});

test('hashPassword, verifyPassword, and sanitizeRow handle credentials safely', () => {
  const hash = hashPassword('segredo123');
  assert.ok(hash.startsWith('scrypt$'));
  assert.equal(verifyPassword('segredo123', hash), true);
  assert.equal(verifyPassword('errado', hash), false);

  const safe = sanitizeRow({ id: 1, email: 'a@b.com', password: hash, secret: 'scrypt$x$y' });
  assert.deepEqual(safe, { id: 1, email: 'a@b.com' });
});
