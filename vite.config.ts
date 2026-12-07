import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  resolve: { tsconfigPaths: true },
  build: {
    license: { fileName: 'licenses/bundled-javascript.md' },
  },
});
