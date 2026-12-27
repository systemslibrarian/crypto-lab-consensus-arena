import { defineConfig, configDefaults } from 'vitest/config';
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide';
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit';

// base must match the GitHub Pages project subpath: https://<user>.github.io/crypto-lab-consensus-arena/
export default defineConfig({
  base: '/crypto-lab-consensus-arena/',
  worker: { format: 'es' as const },
  plugins: [
    pyodideAssets(),
    pythonKit({ directory: 'python', fileName: 'consensus-arena-python-kit.zip', prefix: 'consensus-arena-python-kit' }),
  ],
  test: {
    // Colocated unit tests only; keep Playwright specs in e2e/ out of the Vitest run.
    include: ['src/**/*.test.ts'],
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
});
