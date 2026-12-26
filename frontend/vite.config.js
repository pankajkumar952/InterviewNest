import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import process from 'node:process';

const publicRoutes = ['/', '/support'];

function resolveSiteUrl(configuredUrl, isProduction) {
  const value = configuredUrl?.trim();
  if (!value) {
    if (isProduction) {
      throw new Error('VITE_SITE_URL must be set to the public HTTPS site URL for production builds');
    }
    return 'http://localhost:4500';
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('VITE_SITE_URL must be an absolute site URL');
  }

  const isLoopback = /^(localhost|127(?:\.\d{1,3}){3}|\[::1\])$/i.test(url.hostname);
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('VITE_SITE_URL must contain only the site origin, without credentials, path, query, or fragment');
  }
  if (isProduction && (url.protocol !== 'https:' || isLoopback)) {
    throw new Error('VITE_SITE_URL must be a public HTTPS origin for production builds');
  }

  return url.origin;
}

function createSitemap(siteUrl) {
  const entries = publicRoutes.map((route) => {
    const priority = route === '/' ? '1.0' : '0.5';
    const changeFrequency = route === '/' ? 'weekly' : 'monthly';
    return `  <url>\n    <loc>${siteUrl}${route}</loc>\n    <changefreq>${changeFrequency}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
}

function createRobots(siteUrl) {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /login',
    'Disallow: /signup',
    'Disallow: /dashboard',
    'Disallow: /candidate-dashboard',
    'Disallow: /recruiter-dashboard',
    'Disallow: /room/',
    'Disallow: /aria-setup',
    'Disallow: /aria-interview',
    'Disallow: /study-material',
    'Disallow: /mentorship',
    'Disallow: /interview-roadmap',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

function seoAssetsPlugin(siteUrl) {
  const sitemap = createSitemap(siteUrl);
  const robots = createRobots(siteUrl);

  return {
    name: 'interviewnest-seo-assets',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = request.url?.split('?')[0];
        if (pathname === '/robots.txt') {
          response.setHeader('Content-Type', 'text/plain; charset=utf-8');
          response.end(robots);
          return;
        }
        if (pathname === '/sitemap.xml') {
          response.setHeader('Content-Type', 'application/xml; charset=utf-8');
          response.end(sitemap);
          return;
        }
        next();
      });
    },
    transformIndexHtml(html) {
      const socialImage = `${siteUrl}/interviewnest-social.svg`;
      const updatedHtml = html
        .replace(/(<meta property="og:image" content=")[^"]*(" \/>)/, `$1${socialImage}$2`)
        .replace(
          '</head>',
          `    <meta property="og:url" content="${siteUrl}/" />\n` +
            `    <meta name="twitter:image" content="${socialImage}" />\n` +
            `    <link rel="canonical" href="${siteUrl}/" />\n  </head>`
        );
      return updatedHtml;
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteUrl = resolveSiteUrl(env.VITE_SITE_URL, mode === 'production');
  if (mode === 'production' && !env.VITE_BACKEND_URL?.trim()) {
    throw new Error('VITE_BACKEND_URL must be set for production builds');
  }

  return {
    plugins: [react(), seoAssetsPlugin(siteUrl)],
    server: {
      port: 4500,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalizedId = id.replace(/\\/g, '/');
            if (normalizedId.includes('/node_modules/@tensorflow/tfjs-core/')) {
              return 'tensorflow-core';
            }
            return undefined;
          },
        },
      },
    },
  };
});
