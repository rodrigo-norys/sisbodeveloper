import { defineConfig } from 'astro/config';
import { defaultLanguage, languageCodes } from './src/i18n/languages.ts';

export default defineConfig({
  site: 'https://sisbodeveloper.com.br',
  output: 'static',
  compressHTML: true,
  trailingSlash: 'always',
  build: { format: 'preserve' },
  i18n: {
    locales: languageCodes,
    defaultLocale: defaultLanguage,
    routing: {
      prefixDefaultLocale: true,
      redirectToDefaultLocale: true,
    },
  },
});
