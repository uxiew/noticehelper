import { defineConfig } from 'vite';

// Plain static build: everything lands in dist/ and can be hosted
// as-is (e.g. AWS Amplify Hosting) with no server code.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0
  }
});
