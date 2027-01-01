import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { index: 'src/index.mts' },
  format: ['esm', 'cjs'],
  platform: 'neutral',
  target: 'es2019',
  clean: true,
  // Apps install the package without this repo, so the shared types go into it.
  noExternal: [/^@base\//],
  dts: {
    // Found by path, because whatever comes from node_modules is left out of the .d.ts.
    compilerOptions: {
      baseUrl: '.',
      paths: { '@base/shared-types': ['../shared-types/src/index.mts'] },
    },
  },
});
