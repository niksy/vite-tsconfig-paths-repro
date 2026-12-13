import { defineConfig } from 'vite';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  build: {
    minify: false,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: 'src/main.ts',
      output: {
        entryFileNames: 'repro.js',
        // Name assets after their source folder, e.g. "shared-a.svg"
        assetFileNames: ({ originalFileNames }) =>
          originalFileNames[0]?.replaceAll('/', '-') ?? 'repro[extname]'
      }
    }
  }
});
