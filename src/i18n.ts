import strings from "./languages.json";
type Lang = keyof typeof strings;
const codes = Object.keys(strings) as Lang[];
export function translate(str: string, lang: string) {
  const index = strings.en.indexOf(str);
  return strings[lang as Lang]?.[index] || str;
}
export function language(lang: string) {
  return codes[(codes.indexOf(lang as Lang) + 1) % codes.length];
}
