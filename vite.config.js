import { defineConfig } from 'vite';

// Game and character studio; test fixtures stay outside the production build.
export default defineConfig({
  base: './',
  plugins: [{
    name: 'vite-strip-static-three-fallback',
    transformIndexHtml: {
      order: 'pre',
      handler: html => html.replace(/<!-- static-three:start -->[\s\S]*?<!-- static-three:end -->/g, ''),
    },
  }],
  build: { rollupOptions: { input: { game: 'index.html', character: 'character.html', bestiary: 'dragoes.html' } } },
  server: { host: '0.0.0.0', port: 3000 },
  preview: { host: '0.0.0.0', port: 3000 },
});
