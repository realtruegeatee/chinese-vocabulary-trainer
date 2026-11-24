const { test } = require('node:test');
const assert = require('node:assert/strict');
const { APP_URL, isSecureUrl, isAppUrl } = require('./navigation.cjs');

test('desktop opens the published Hanzi Heft app', () => {
  assert.equal(APP_URL, 'https://inkling-chinese-recall.lovable.app');
  assert.equal(isAppUrl(`${APP_URL}/decks`), true);
  assert.equal(isAppUrl('https://example.com'), false);
});

test('navigation blocks local files, scripts and insecure URLs', () => {
  for (const url of ['file:///C:/Windows/system.ini', 'javascript:alert(1)', 'http://example.com', 'https://user:password@example.com', 'invalid']) {
    assert.equal(isSecureUrl(url), false);
  }
  assert.equal(isSecureUrl('https://accounts.google.com/'), true);
});