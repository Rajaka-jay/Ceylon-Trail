const publicOrigins = new Set(['https://rajaka-jay.github.io', 'https://ceylon-trail.vercel.app']);
// Extra deployed frontend origins may be configured without exposing any credentials.
export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  const additional = (process.env.CORS_ORIGINS ?? '').split(',').map(value => value.trim()).filter(Boolean);
  return publicOrigins.has(origin) || additional.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}
