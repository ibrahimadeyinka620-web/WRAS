import test from 'node:test';
import assert from 'node:assert/strict';
import { FICTIONAL_PATIENTS, NOT_RECORDED_LABEL, formatField } from './patients';

test('Stage 1 + 2: Exactly three fictional patients exist', () => {
  assert.equal(FICTIONAL_PATIENTS.length, 3);
  const beds = FICTIONAL_PATIENTS.map((p) => p.bed);
  assert.deepEqual(beds, ['Bed 1', 'Bed 2', 'Bed 3']);
});

test('Patient 1: Musa Bello specifications', () => {
  const p = FICTIONAL_PATIENTS.find((item) => item.id === 'musa-bello');
  assert.ok(p, 'Musa Bello must exist');
  assert.equal(p.name, 'Musa Bello');
  assert.equal(p.bed, 'Bed 1');
  assert.equal(p.admissionReason, 'Post-operative observation');
  assert.equal(p.weight, '68 kg');
  assert.equal(p.lastUpdated, 'December 18, 2026');
  assert.equal(p.latestNote, 'Patient reports reduced pain.');
  assert.equal(p.currentMedication, null);
  assert.equal(p.nextCheckup, 'December 20, 2026');
  assert.ok(p.activities.length > 0);
});

test('Patient 2: Ada Eze specifications with missing fields', () => {
  const p = FICTIONAL_PATIENTS.find((item) => item.id === 'ada-eze');
  assert.ok(p, 'Ada Eze must exist');
  assert.equal(p.name, 'Ada Eze');
  assert.equal(p.bed, 'Bed 2');
  assert.equal(p.admissionReason, 'Observation following a fictional injury');
  assert.equal(p.weight, null);
  assert.equal(formatField(p.weight), NOT_RECORDED_LABEL);
  assert.equal(p.lastUpdated, 'December 18, 2026');
  assert.equal(p.latestNote, 'Patient is awaiting a routine review.');
  assert.equal(p.currentMedication, null);
  assert.equal(formatField(p.currentMedication), NOT_RECORDED_LABEL);
  assert.equal(p.nextCheckup, null);
  assert.equal(formatField(p.nextCheckup), NOT_RECORDED_LABEL);
});

test('Patient 3: Tunde Balogun specifications', () => {
  const p = FICTIONAL_PATIENTS.find((item) => item.id === 'tunde-balogun');
  assert.ok(p, 'Tunde Balogun must exist');
  assert.equal(p.name, 'Tunde Balogun');
  assert.equal(p.bed, 'Bed 3');
  assert.equal(p.admissionReason, 'Post-operative recovery observation');
  assert.equal(p.weight, '72 kg');
  assert.equal(p.lastUpdated, 'December 17, 2026');
  assert.equal(p.latestNote, 'Routine observation recorded.');
  assert.equal(p.currentMedication, null);
  assert.equal(formatField(p.currentMedication), NOT_RECORDED_LABEL);
  assert.equal(p.nextCheckup, 'December 20, 2026');
});

test('formatField helper honesty', () => {
  assert.equal(formatField(null), 'Not recorded.');
  assert.equal(formatField(undefined), 'Not recorded.');
  assert.equal(formatField(''), 'Not recorded.');
  assert.equal(formatField('   '), 'Not recorded.');
  assert.equal(formatField('68 kg'), '68 kg');
});
