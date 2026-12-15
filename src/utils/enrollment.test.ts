import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGenericCrestDataUrl,
  createInitialStudentData,
  formatCardDate,
  getCurrentTermDefaults,
  parseIsoDate,
  shiftHexLuminance,
  validateStudentCard,
} from './enrollment';

test('parseIsoDate validates real calendar dates and rejects invalid ones', () => {
  assert.ok(parseIsoDate('2026-12-15') !== null);
  assert.equal(parseIsoDate('2026-02-30'), null);
  assert.equal(parseIsoDate('15-12-2026'), null);
  assert.equal(parseIsoDate(''), null);
});

test('formatCardDate formats YYYY-MM-DD cleanly', () => {
  assert.equal(formatCardDate('2026-12-15'), '15 Dec 2026');
  assert.equal(formatCardDate('2027-01-04'), '04 Jan 2027');
});

test('validateStudentCard approves initial defaults for current reference date', () => {
  const ref = new Date(2026, 11, 15);
  const initial = createInitialStudentData(ref);
  const result = validateStudentCard(initial, ref);

  assert.equal(result.isProofValid, true);
  assert.equal(result.isCardReady, true);
  assert.equal(result.academicTermCheck.valid, true);
  assert.equal(result.issueDateCheck.valid, true);
  assert.equal(result.expirationDateCheck.valid, true);
  assert.equal(result.missingFields.length, 0);
});

test('issueDate 90-day boundary is enforced accurately', () => {
  const ref = new Date(2026, 11, 15);
  const base = createInitialStudentData(ref);

  const at90Days = validateStudentCard({ ...base, issueDate: '2026-09-16' }, ref);
  assert.equal(at90Days.issueDateCheck.valid, true);
  assert.equal(at90Days.daysSinceIssue, 90);

  const at91Days = validateStudentCard({ ...base, issueDate: '2026-09-15' }, ref);
  assert.equal(at91Days.issueDateCheck.valid, false);
  assert.equal(at91Days.daysSinceIssue, 91);

  const futureIssue = validateStudentCard({ ...base, issueDate: '2026-12-20' }, ref);
  assert.equal(futureIssue.issueDateCheck.valid, false);
});

test('expirationDate validity enforces unexpired dates', () => {
  const ref = new Date(2026, 11, 15);
  const base = createInitialStudentData(ref);

  const expired = validateStudentCard({ ...base, expirationDate: '2026-12-14' }, ref);
  assert.equal(expired.expirationDateCheck.valid, false);
  assert.equal(expired.daysUntilExpiry, -1);

  const todayValid = validateStudentCard({ ...base, expirationDate: '2026-12-15' }, ref);
  assert.equal(todayValid.expirationDateCheck.valid, true);
  assert.equal(todayValid.daysUntilExpiry, 0);
});

test('overall proof is valid if at least one criterion passes, and fails if all three fail', () => {
  const ref = new Date(2026, 11, 15);
  const base = createInitialStudentData(ref);

  const onlyExpiryValid = validateStudentCard(
    {
      ...base,
      academicTerm: 'Fall 2022',
      academicYear: '2022–2023',
      issueDate: '2022-09-01',
      expirationDate: '2027-01-31',
    },
    ref
  );
  assert.equal(onlyExpiryValid.isProofValid, true);

  const allFail = validateStudentCard(
    {
      ...base,
      academicTerm: 'Fall 2022',
      academicYear: '2022–2023',
      issueDate: '2022-09-01',
      expirationDate: '2023-08-31',
    },
    ref
  );
  assert.equal(allFail.isProofValid, false);
  assert.equal(allFail.isCardReady, false);
});

test('missing university name or student details marks card not ready', () => {
  const ref = new Date(2026, 11, 15);
  const base = createInitialStudentData(ref);
  const missing = validateStudentCard(
    {
      ...base,
      fullName: '  ',
      photoDataUrl: '',
      university: { ...base.university, name: '' },
    },
    ref
  );

  assert.equal(missing.isCardReady, false);
  assert.deepEqual(missing.missingFields, ['University name', 'Full name', 'Student image']);
});

test('getCurrentTermDefaults computes trimester correctly', () => {
  const spring = getCurrentTermDefaults(new Date(2026, 1, 10));
  assert.equal(spring.academicTerm, 'Spring 2026');
  assert.equal(spring.academicYear, '2025–2026');

  const summer = getCurrentTermDefaults(new Date(2026, 6, 10));
  assert.equal(summer.academicTerm, 'Summer 2026');

  const fall = getCurrentTermDefaults(new Date(2026, 10, 10));
  assert.equal(fall.academicTerm, 'Fall 2026');
  assert.equal(fall.academicYear, '2026–2027');
});

test('helper utilities produce valid hex shifts and generic crest SVG', () => {
  assert.equal(shiftHexLuminance('#6F0D32', -10).startsWith('#'), true);
  const crest = createGenericCrestDataUrl('MIT', '#1B365D');
  assert.ok(crest.startsWith('data:image/svg+xml;utf8,'));
  assert.ok(decodeURIComponent(crest).includes('MIT'));
});
