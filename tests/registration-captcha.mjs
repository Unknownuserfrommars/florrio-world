import assert from 'node:assert/strict';

// Test-only raster reader for our own generated CAPTCHA, never shipped to browsers.
export function readRegistrationCaptcha(uri) {
  const bitmap = Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64');
  assert.equal(bitmap.toString('ascii', 0, 2), 'BM');
  const offset = bitmap.readUInt32LE(10);
  const width = bitmap.readUInt32LE(18);
  const height = bitmap.readUInt32LE(22);
  const glyphs = [
    [14, 17, 1, 2, 4, 8, 31], [30, 1, 1, 14, 1, 1, 30],
    [2, 6, 10, 18, 31, 2, 2], [31, 16, 16, 30, 1, 1, 30],
    [14, 16, 16, 30, 17, 17, 14], [31, 1, 2, 4, 8, 8, 8],
    [14, 17, 17, 14, 17, 17, 14], [14, 17, 17, 15, 1, 1, 14],
  ];
  let answer = '';
  for (let slot = 0; slot < 5; slot++) {
    let best = -Infinity, digit;
    for (let candidate = 0; candidate < glyphs.length; candidate++)
      for (let x = 10 + slot * 29; x < 15 + slot * 29; x++)
        for (let y = 10; y < 18; y++)
          for (let skew = -1; skew <= 1; skew++) {
            let score = 0;
            for (let row = 0; row < 7; row++)
              for (let col = 0; col < 5; col++)
                for (let dy = 0; dy < 4; dy++)
                  for (let dx = 0; dx < 3; dx++) {
                    const px = x + col * 3 + dx + Math.trunc(skew * row / 2);
                    const py = y + row * 4 + dy;
                    const ink = bitmap[offset + (height - 1 - py) * width + px] === 0;
                    const expected = Boolean(glyphs[candidate][row] & (1 << (4 - col)));
                    score += ink === expected ? 1 : -1;
                  }
            if (score > best) {
              best = score;
              digit = String(candidate + 2);
            }
          }
    assert.ok(best > 350, 'CAPTCHA glyph must be readable');
    answer += digit;
  }
  return answer;
}

export async function registrationCaptcha(url) {
  const response = await fetch(new URL('/world/accounts/captcha', url));
  const captcha = await response.json();
  assert.equal(response.status, 200, JSON.stringify(captcha));
  return { captchaId: captcha.id, captchaAnswer: readRegistrationCaptcha(captcha.image) };
}
