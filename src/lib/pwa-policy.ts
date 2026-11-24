export function refuseServiceWorker(host: string, production: boolean, framed: boolean, disabled: boolean) {
  host = host.toLowerCase();
  return !production || framed || disabled ||
    host === 'lovableproject.com' || host.endsWith('.lovableproject.com') ||
    host === 'lovableproject-dev.com' || host.endsWith('.lovableproject-dev.com') ||
    host === 'beta.lovable.dev' || host.endsWith('.beta.lovable.dev') ||
    (/\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host) &&
      (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(host.split('.')[0] ?? '') || /^project--.+-dev$/.test(host.split('.')[0] ?? '')));
}