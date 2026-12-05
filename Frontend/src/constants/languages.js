export const DEFAULT_LANGUAGE = "en";

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", nativeLabel: "English", short: "EN" },
  { code: "fr", label: "French", nativeLabel: "Français", short: "FR" },
  { code: "de", label: "German", nativeLabel: "Deutsch", short: "DE" },
  { code: "es", label: "Spanish", nativeLabel: "Español", short: "ES" },
  { code: "it", label: "Italian", nativeLabel: "Italiano", short: "IT" },
  { code: "nl", label: "Dutch", nativeLabel: "Nederlands", short: "NL" },
  { code: "ru", label: "Russian", nativeLabel: "Русский", short: "RU" },
  { code: "zh-CN", label: "Chinese", nativeLabel: "中文", short: "ZH" },
  { code: "ja", label: "Japanese", nativeLabel: "日本語", short: "JA" },
  { code: "ko", label: "Korean", nativeLabel: "한국어", short: "KO" },
  { code: "ar", label: "Arabic", nativeLabel: "العربية", short: "AR" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी", short: "HI" },
  { code: "si", label: "Sinhala", nativeLabel: "සිංහල", short: "SI" },
  { code: "ta", label: "Tamil", nativeLabel: "தமிழ்", short: "TA" },
];

export const SUPPORTED_LANGUAGE_CODES = SUPPORTED_LANGUAGES.map((l) => l.code).join(",");

export function getLanguageByCode(code) {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === code) ||
    SUPPORTED_LANGUAGES[0]
  );
}
