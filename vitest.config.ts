import { defineConfig } from 'vitest/config';

// O checkout de publicação é uma cópia de distribuição, não outra suíte clínica.
export default defineConfig({test:{include:['packages/**/*.test.ts','apps/**/*.test.ts','apps/**/*.test.mjs']}});
