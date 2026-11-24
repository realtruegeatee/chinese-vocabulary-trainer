import { expect, it } from 'vitest';
import { refuseServiceWorker } from './pwa-policy';
it('never registers offline caching in preview or development', () => {
  expect(refuseServiceWorker('id-preview--abc.lovable.app', true, false, false)).toBe(true);
  expect(refuseServiceWorker('id-preview-2--abc.lovable.app', true, false, false)).toBe(true);
  expect(refuseServiceWorker('project--abc-dev.lovable.app', true, false, false)).toBe(true);
  expect(refuseServiceWorker('localhost', false, false, false)).toBe(true);
});
it('permits installed published apps but respects iframe and kill switch', () => {
  expect(refuseServiceWorker('inkling-chinese-recall.lovable.app', true, false, false)).toBe(false);
  expect(refuseServiceWorker('inkling-chinese-recall.lovable.app', true, true, false)).toBe(true);
  expect(refuseServiceWorker('inkling-chinese-recall.lovable.app', true, false, true)).toBe(true);
});