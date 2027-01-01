import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.mts', 'src/finishDeletions.mts'],
  target: 'node22',
  format: ['esm'],
  noExternal: [/@base\/.+$/],
  splitting: false,
  sourcemap: true,
  platform: 'node',
  clean: true,
});
