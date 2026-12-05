import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'url'
import { defineConfig } from 'vite'
import htmlInject from 'vite-plugin-html-inject'
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer'

const __dirname = dirname(fileURLToPath(import.meta.url))

const fixGithubPagesLinks = () => ({
  name: 'fix-github-pages-links',
  transformIndexHtml(html) {
    let modifiedHtml = html;

    modifiedHtml = modifiedHtml.replace(/href="\/([a-zA-Z0-9-]+)(\.html)?"/g, 'href="$1$2"');

    modifiedHtml = modifiedHtml.replace(/href="\/"/g, 'href="./"');

    const scriptPatch = `
      <script>
        (function() {
          document.addEventListener('click', function(e) {
            const link = e.target.closest('a');
            if (!link) return;

            const href = link.getAttribute('href');
            if (!href) return;

            if (href === '/') {
              e.preventDefault();
              window.location.href = './';
            }

            if (href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/estatein/')) {
               e.preventDefault();
               window.location.href = '.' + href;
            }
          });
        })();
      </script>
    `;

    return modifiedHtml.replace('</head>', scriptPatch + '</head>');
  }
})

export default defineConfig(({ mode }) => {
  const isGHPages = process.env.BUILD_TARGET === 'gh-pages'

  return {
    base: isGHPages
      ? '/estatein/'
      : (mode === 'bitrix' ? '/local/templates/estatein/' : '/'),

    plugins: [
      htmlInject(),
      ViteImageOptimizer({
        png: { quality: 80 },
        jpeg: { quality: 82 },
        jpg: { quality: 82 },
        webp: { quality: 80 },
        avif: { quality: 65 },
        svg: {
          multipass: true,
          plugins: [{ name: 'preset-default' }],
        },
      }),
      isGHPages && fixGithubPagesLinks()
    ].filter(Boolean),

    build: {
      outDir: mode === 'bitrix' ? 'dist-bitrix' : 'dist',
      manifest: mode === 'bitrix',
      rollupOptions: {
        input: {
          home: resolve(__dirname, 'index.html'),
          error404: resolve(__dirname, '404.html'),
          about: resolve(__dirname, 'about.html'),
          properties: resolve(__dirname, 'properties.html'),
          contact: resolve(__dirname, 'contacts.html'),
          services: resolve(__dirname, 'services.html'),
          propertyDetails: resolve(__dirname, 'property-details.html'),
        },
      },
    },
  }
})
