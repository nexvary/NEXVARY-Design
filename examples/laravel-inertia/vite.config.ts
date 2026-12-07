import { defineConfig } from 'vite';

export default defineConfig({
  base: '/build/',
  publicDir: false,
  build: {
    outDir: 'public/build',
    cssCodeSplit: false,
    rolldownOptions: {
      input: 'main.tsx',
      output: {
        entryFileNames: 'app.js',
        assetFileNames: (asset) => asset.names.some((name) => name.endsWith('.css')) ? 'app.css' : '[name]-[hash][extname]',
      },
    },
  },
});
