// Одна запись словаря. Данные собираются из Google-таблицы скриптом scripts/fetch-terms.mjs
export interface Term {
  id: string;
  section: string;
  term: string;
  definition: string;
  usageExample: string | null;
  englishEquivalent: string | null;
  relatedTerms: string[] | null;
  source: string | null;
  url: string | null;
}
