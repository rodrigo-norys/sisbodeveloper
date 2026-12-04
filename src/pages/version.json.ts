import { env } from 'node:process';
import type { APIRoute } from 'astro';

const VERSION_TAG = /^v\d+$/;

export const GET: APIRoute = () => {
  const version = env['SITE_VERSION'] ?? 'v0';
  if (!VERSION_TAG.test(version)) throw new Error(`SITE_VERSION must be v<N>, got "${version}"`);
  return new Response(JSON.stringify({ version }));
};
