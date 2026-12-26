import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';
export default tseslint.config(
  { ignores:['**/node_modules/**','**/dist/**','.npm-cache/**','publication/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { files:['**/*.{ts,tsx,js,mjs}'],languageOptions:{parserOptions:{tsconfigRootDir:import.meta.dirname},globals:{ console:'readonly',process:'readonly',URL:'readonly',setTimeout:'readonly' }} },
  { files:['apps/web/src/**/*.{ts,tsx}'],languageOptions:{globals:Object.fromEntries(['window','document','navigator','crypto','localStorage','btoa','atob','TextEncoder','TextDecoder','Blob','File','BeforeUnloadEvent','CryptoKey','addEventListener','removeEventListener'].map(k=>[k,'readonly']))} },
  { files:['**/*.tsx'],plugins:{'react-hooks':hooks},rules:hooks.configs.recommended.rules }
);
