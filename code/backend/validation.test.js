const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeEnum, isValidDateOnly } = require('./validation');

test('movement type accepts only ENTRY or EXIT, case-insensitively', () => {
  assert.equal(normalizeEnum('entry', ['ENTRY', 'EXIT']), 'ENTRY');
  assert.equal(normalizeEnum(' EXIT ', ['ENTRY', 'EXIT']), 'EXIT');
  assert.equal(normalizeEnum('sideways', ['ENTRY', 'EXIT']), null);
  assert.equal(normalizeEnum('', ['ENTRY', 'EXIT']), null);
});

test('date-only validation rejects impossible and non-ISO dates', () => {
  assert.equal(isValidDateOnly('2026-12-03'), true);
  assert.equal(isValidDateOnly('2024-02-29'), true);
  assert.equal(isValidDateOnly('2026-02-29'), false);
  assert.equal(isValidDateOnly('2026-13-01'), false);
  assert.equal(isValidDateOnly('2026-2-03'), false);
});
