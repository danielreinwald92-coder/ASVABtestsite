'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scoreWalkthrough, preparationFor } = require('../../scripts/job-guidance.js');
const DATA = require('../../js/job-requirements.js');

test('score examples retain alternatives and simultaneous requirements', () => {
  const lines = scoreWalkthrough([[{ c: 'MM', min: 92 }], [{ c: 'MM', min: 87 }, { c: 'GT', min: 85 }]]);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /MM.*92/);
  assert.match(lines[1], /MM.*87.*GT.*85/);
  assert.match(lines[1], /all requirements/);
});
test('weighted examples show multiplication and a correctly computed shortfall', () => {
  const [line] = scoreWalkthrough([[{ sum: { AR: 1, MK: 2, GS: 1 }, min: 226 }]]);
  assert.match(line, /50 \+ 2 x 50 \+ 50 = 200/);
  assert.match(line, /26 points short/);
});
test('special tests and omitted sections are never converted into practice scores', () => {
  const lines = scoreWalkthrough([[{ test: 'DLAB', min: 110 }], [{ sum: { MK: 1, AO: 1 }, min: 100 }], [{ afqt: 65 }]]);
  assert.match(lines[0], /does not administer/);
  assert.match(lines[1], /does not measure/);
  assert.doesNotMatch(lines[1], /50 \+/);
  assert.match(lines[2], /percentile.*65/);
});
test('every featured job has its own preparation notes; missing entries fail the build', () => {
  const seen = new Set();
  for (const key of DATA.ORDER) for (const job of DATA.BRANCHES[key].jobs.filter(j => j.featured)) {
    const note = preparationFor(key, job.code);
    assert.ok(note.application && note.question);
    assert.ok(!seen.has(note.application), `${key} ${job.code} needs distinct guidance`);
    seen.add(note.application);
  }
  assert.throws(() => preparationFor('army', 'MISSING'), /Missing preparation/);
});
