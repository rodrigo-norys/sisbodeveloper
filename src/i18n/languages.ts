export const languages = [
  { code: 'pt-br', name: 'Português' },
  { code: 'en', name: 'English' },
] as const;

export type Language = (typeof languages)[number];
export type LanguageCode = Language['code'];

export const defaultLanguage: LanguageCode = 'pt-br';

export const languageCodes: LanguageCode[] = languages.map((language) => language.code);

export function homePath(code: LanguageCode): string {
  return `/${code}/`;
}
