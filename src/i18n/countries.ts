import type { LangCode } from './dictionaries'

export const COUNTRY_STORAGE_KEY = 'englishcore_country'

export interface CountryOption {
  code: string
  lang: LangCode
  name: Record<LangCode, string>
}

/** Countries mapped to the three UI languages the platform actually has. */
export const COUNTRIES: CountryOption[] = [
  { code: 'TM', lang: 'tm', name: { en: 'Turkmenistan', ru: 'Туркменистан', tm: 'Türkmenistan' } },
  { code: 'RU', lang: 'ru', name: { en: 'Russia', ru: 'Россия', tm: 'Russiýa' } },
  { code: 'BY', lang: 'ru', name: { en: 'Belarus', ru: 'Беларусь', tm: 'Belarus' } },
  { code: 'KZ', lang: 'ru', name: { en: 'Kazakhstan', ru: 'Казахстан', tm: 'Gazagystan' } },
  { code: 'KG', lang: 'ru', name: { en: 'Kyrgyzstan', ru: 'Кыргызстан', tm: 'Gyrgyzystan' } },
  { code: 'UZ', lang: 'ru', name: { en: 'Uzbekistan', ru: 'Узбекистан', tm: 'Özbegistan' } },
  { code: 'TJ', lang: 'ru', name: { en: 'Tajikistan', ru: 'Таджикистан', tm: 'Täjigistan' } },
  { code: 'AM', lang: 'ru', name: { en: 'Armenia', ru: 'Армения', tm: 'Ermenistan' } },
  { code: 'AZ', lang: 'ru', name: { en: 'Azerbaijan', ru: 'Азербайджан', tm: 'Azerbaýjan' } },
  { code: 'MD', lang: 'ru', name: { en: 'Moldova', ru: 'Молдова', tm: 'Moldowa' } },
  { code: 'TR', lang: 'en', name: { en: 'Turkey', ru: 'Турция', tm: 'Türkiýe' } },
  { code: 'US', lang: 'en', name: { en: 'United States', ru: 'США', tm: 'ABŞ' } },
  { code: 'GB', lang: 'en', name: { en: 'United Kingdom', ru: 'Великобритания', tm: 'Beýik Britaniýa' } },
  { code: 'CA', lang: 'en', name: { en: 'Canada', ru: 'Канада', tm: 'Kanada' } },
  { code: 'AU', lang: 'en', name: { en: 'Australia', ru: 'Австралия', tm: 'Awstraliýa' } },
  { code: 'DE', lang: 'en', name: { en: 'Germany', ru: 'Германия', tm: 'Germaniýa' } },
  { code: 'FR', lang: 'en', name: { en: 'France', ru: 'Франция', tm: 'Fransiýa' } },
  { code: 'AE', lang: 'en', name: { en: 'United Arab Emirates', ru: 'ОАЭ', tm: 'BAE' } },
  { code: 'IN', lang: 'en', name: { en: 'India', ru: 'Индия', tm: 'Hindistan' } },
  { code: 'CN', lang: 'en', name: { en: 'China', ru: 'Китай', tm: 'Hytaý' } },
  { code: 'KR', lang: 'en', name: { en: 'South Korea', ru: 'Южная Корея', tm: 'Günorta Koreýa' } },
  { code: 'JP', lang: 'en', name: { en: 'Japan', ru: 'Япония', tm: 'Ýaponiýa' } },
  { code: 'PK', lang: 'en', name: { en: 'Pakistan', ru: 'Пакистан', tm: 'Päkistan' } },
  { code: 'AF', lang: 'en', name: { en: 'Afghanistan', ru: 'Афганистан', tm: 'Owganystan' } },
  { code: 'IR', lang: 'en', name: { en: 'Iran', ru: 'Иран', tm: 'Eýran' } },
  { code: 'SA', lang: 'en', name: { en: 'Saudi Arabia', ru: 'Саудовская Аравия', tm: 'Saud Arabystany' } },
  { code: 'OTHER', lang: 'en', name: { en: 'Other country', ru: 'Другая страна', tm: 'Başga ýurt' } },
]

export function countryByCode(code: string | null | undefined): CountryOption {
  return COUNTRIES.find((country) => country.code === code) ?? COUNTRIES[0]
}

export function detectCountryCode(): string {
  try {
    const stored = localStorage.getItem(COUNTRY_STORAGE_KEY)
    if (stored && COUNTRIES.some((country) => country.code === stored)) return stored
  } catch {
    /* ignore */
  }

  const locale = (typeof navigator !== 'undefined' ? navigator.language : 'en').toLowerCase()
  const region = locale.split('-')[1]?.toUpperCase()
  if (region && COUNTRIES.some((country) => country.code === region)) return region
  if (locale.startsWith('tk')) return 'TM'
  if (locale.startsWith('ru')) return 'RU'
  return 'TM'
}

export function saveCountryCode(code: string) {
  try {
    localStorage.setItem(COUNTRY_STORAGE_KEY, code)
  } catch {
    /* ignore */
  }
}
