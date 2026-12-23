import { readFileSync } from 'node:fs';
import type { Plugin, UserConfig } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import config from './vite.config';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');

/** index.html as the build writes it, with VITE_SITE_URL set to `siteUrl`. */
function builtHtml(siteUrl: string): string {
  vi.stubEnv('VITE_SITE_URL', siteUrl);
  const { plugins } = config({ mode: 'test', command: 'build' }) as UserConfig;
  const plugin = (plugins as Plugin[]).find((p) => p.name === 'absolute-og-image');
  return (plugin!.transformIndexHtml as unknown as (page: string) => string)(html);
}

afterEach(() => vi.unstubAllEnvs());

describe('og:image', () => {
  it('is a full URL when VITE_SITE_URL is set, whatever slashes it ends in', () => {
    const image = 'content="https://events.example.com/og-image.png"';
    expect(builtHtml('https://events.example.com')).toContain(image);
    expect(builtHtml('https://events.example.com//')).toContain(image);
  });

  it('stays relative without it', () => {
    expect(builtHtml('')).toBe(html);
  });
});
