const APP_URL = 'https://inkling-chinese-recall.lovable.app';

function isSecureUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isAppUrl(value) {
  return isSecureUrl(value) && new URL(value).origin === new URL(APP_URL).origin;
}

module.exports = { APP_URL, isSecureUrl, isAppUrl };