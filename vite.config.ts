import { defineConfig, type Plugin } from 'vite';

/**
 * base: './' makes every asset URL relative, so the same build works at
 *   https://USERNAME.github.io/            (user/organisation site)
 *   https://USERNAME.github.io/REPOSITORY/ (project site)
 *
 * SITE_URL (optional, e.g. "https://username.github.io/anza/") is only used to
 * make the social-preview image URL absolute, which link-preview crawlers need.
 * The GitHub Actions workflow sets it automatically.
 */
function siteUrl(): Plugin {
  const raw = process.env.SITE_URL?.trim() ?? '';
  const url = raw && !raw.endsWith('/') ? `${raw}/` : raw;
  return {
    name: 'anza-site-url',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        // Without a SITE_URL, fall back to a relative path.
        return html.replaceAll('%SITE_URL%og-image.jpg', `${url || './'}og-image.jpg`);
      },
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [siteUrl()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    cssMinify: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
});
