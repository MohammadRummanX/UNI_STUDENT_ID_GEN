import test from 'node:test';
import assert from 'node:assert/strict';
import { CODE128_PATTERNS, encodeCode128B, generateQrMatrix } from './codes';

test('CODE128_PATTERNS table satisfies ISO/IEC 15417 module sum invariants', () => {
  assert.equal(CODE128_PATTERNS.length, 107);
  const unique = new Set(CODE128_PATTERNS);
  assert.equal(unique.size, 107);

  for (let i = 0; i < 106; i++) {
    const p = CODE128_PATTERNS[i];
    assert.equal(p.length, 6, `Symbol ${i} should have 6 elements`);
    const sum = p.split('').reduce((acc, ch) => acc + Number(ch), 0);
    assert.equal(sum, 11, `Symbol ${i} should sum to 11 modules`);
  }

  const stop = CODE128_PATTERNS[106];
  assert.equal(stop.length, 7);
  assert.equal(
    stop.split('').reduce((acc, ch) => acc + Number(ch), 0),
    13
  );
});

test('encodeCode128B round-trips back to exact Student ID string', () => {
  const samples = ['24100421', 'EDU-25200899', '2026001A'];

  for (const sample of samples) {
    const encoded = encodeCode128B(sample, 10);
    assert.equal(encoded.text, sample);
    assert.equal(encoded.symbolValues[0], 104); // Start B
    assert.equal(encoded.symbolValues[encoded.symbolValues.length - 1], 106); // Stop

    // Reconstruct raw run-length widths from rendered bars + gaps (excluding quiet zones)
    const startX = encoded.quietZoneModules;
    const endX = encoded.totalModules - encoded.quietZoneModules;
    const widths: number[] = [];
    let cursor = startX;
    for (const bar of encoded.bars) {
      if (bar.x > cursor) {
        widths.push(bar.x - cursor); // space
      }
      widths.push(bar.width); // bar
      cursor = bar.x + bar.width;
    }
    assert.equal(cursor, endX);

    // Decode symbols sequentially from widths
    const decodedSymbols: number[] = [];
    let pos = 0;
    while (pos < widths.length) {
      const remaining = widths.length - pos;
      const take = remaining === 7 ? 7 : 6;
      const pattern = widths.slice(pos, pos + take).join('');
      const idx = CODE128_PATTERNS.indexOf(pattern);
      assert.ok(idx !== -1, `Unknown pattern ${pattern}`);
      decodedSymbols.push(idx);
      pos += take;
    }

    assert.equal(decodedSymbols[0], 104);
    assert.equal(decodedSymbols[decodedSymbols.length - 1], 106);

    // Verify checksum
    const dataSyms = decodedSymbols.slice(1, -2);
    const checkSym = decodedSymbols[decodedSymbols.length - 2];
    let expectedCheck = 104;
    dataSyms.forEach((v, i) => {
      expectedCheck += (i + 1) * v;
    });
    assert.equal(checkSym, expectedCheck % 103);

    const decodedText = dataSyms.map((v) => String.fromCharCode(v + 32)).join('');
    assert.equal(decodedText, sample);
  }
});

test('generateQrMatrix produces valid ISO QR code with 7x7 finder patterns', () => {
  const matrix = generateQrMatrix('24100421');
  const n = matrix.length;
  assert.ok(n >= 21);
  assert.equal(matrix[0].length, n);

  // Top-left 7x7 finder outer ring and 3x3 center
  assert.equal(matrix[0][0], true);
  assert.equal(matrix[1][1], false);
  assert.equal(matrix[3][3], true);
  assert.equal(matrix[0][6], true);
  assert.equal(matrix[6][0], true);

  // Top-right 7x7 finder
  assert.equal(matrix[0][n - 1], true);
  assert.equal(matrix[1][n - 2], false);
  assert.equal(matrix[3][n - 4], true);

  // Bottom-left 7x7 finder
  assert.equal(matrix[n - 1][0], true);
  assert.equal(matrix[n - 2][1], false);
  assert.equal(matrix[n - 4][3], true);
});
