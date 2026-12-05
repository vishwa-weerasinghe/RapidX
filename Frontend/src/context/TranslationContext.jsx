import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGE_CODES,
  SUPPORTED_LANGUAGES,
  getLanguageByCode,
} from "../constants/languages";

const STORAGE_KEY = "preferred_language";
const GOOGLE_SCRIPT_ID = "google-translate-script";
const GOOGLE_CONTAINER_ID = "google_translate_element";

const TranslationContext = createContext(null);

export function readGoogTransCookie() {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith("googtrans="));
  if (!match) return null;

  const rawValue = decodeURIComponent(match.slice("googtrans=".length));
  const parts = rawValue.split("/").filter(Boolean);
  const targetLang = parts[parts.length - 1];
  if (!targetLang) return null;

  const matched = SUPPORTED_LANGUAGES.find((l) => l.code === targetLang);
  return matched ? matched.code : null;
}

export function setGoogTransCookie(langCode) {
  if (typeof document === "undefined") return;
  const value = `/en/${langCode}`;
  document.cookie = `googtrans=${value}; path=/; SameSite=Lax`;

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host && host.includes(".")) {
      document.cookie = `googtrans=${value}; path=/; domain=${host}; SameSite=Lax`;
      document.cookie = `googtrans=${value}; path=/; domain=.${host}; SameSite=Lax`;
    }
  }
}

export function clearGoogTransCookie() {
  if (typeof document === "undefined") return;
  const expired = "expires=Thu, 01 Jan 1970 00:00:00 GMT";
  document.cookie = `googtrans=; ${expired}; path=/`;

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host) {
      document.cookie = `googtrans=; ${expired}; path=/; domain=${host}`;
      if (host.includes(".")) {
        document.cookie = `googtrans=; ${expired}; path=/; domain=.${host}`;
      }
    }
  }
}

function getInitialLanguage() {
  const cookieLang = readGoogTransCookie();
  if (cookieLang) return cookieLang;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }

  return DEFAULT_LANGUAGE;
}

function ensureTranslateContainer() {
  if (typeof document === "undefined") return null;
  let container = document.getElementById(GOOGLE_CONTAINER_ID);
  if (!container && document.body) {
    container = document.createElement("div");
    container.id = GOOGLE_CONTAINER_ID;
    container.setAttribute("aria-hidden", "true");
    container.className = "notranslate";
    container.style.position = "absolute";
    container.style.width = "1px";
    container.style.height = "1px";
    container.style.overflow = "hidden";
    container.style.clip = "rect(0, 0, 0, 0)";
    container.style.whiteSpace = "nowrap";
    document.body.appendChild(container);
  }
  return container;
}

export function TranslationProvider({
  children,
  onReload = () => window.location.reload(),
  disableScriptLoad = false,
}) {
  const [currentLanguage, setCurrentLanguage] = useState(getInitialLanguage);
  const [isReady, setIsReady] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const pendingLangRef = useRef(null);
  const retryTimerRef = useRef(null);

  const applyToGoogleCombo = useCallback((langCode) => {
    if (typeof document === "undefined") return false;
    const combo = document.querySelector(".goog-te-combo");
    if (!combo) return false;

    if (combo.value !== langCode) {
      combo.value = langCode;
    }
    combo.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }, []);

  const scheduleApply = useCallback(
    (langCode) => {
      if (retryTimerRef.current) {
        clearInterval(retryTimerRef.current);
        retryTimerRef.current = null;
      }

      if (applyToGoogleCombo(langCode)) {
        setIsTranslating(false);
        return;
      }

      pendingLangRef.current = langCode;
      let attempts = 0;
      retryTimerRef.current = setInterval(() => {
        attempts += 1;
        const target = pendingLangRef.current;
        if (!target || target === DEFAULT_LANGUAGE) {
          clearInterval(retryTimerRef.current);
          retryTimerRef.current = null;
          setIsTranslating(false);
          return;
        }
        if (applyToGoogleCombo(target) || attempts >= 50) {
          clearInterval(retryTimerRef.current);
          retryTimerRef.current = null;
          setIsTranslating(false);
        }
      }, 100);
    },
    [applyToGoogleCombo]
  );

  useEffect(() => {
    if (disableScriptLoad || typeof window === "undefined" || typeof document === "undefined") {
      return undefined;
    }

    // Ensure cookie matches saved preference before Google Translate initializes
    if (currentLanguage !== DEFAULT_LANGUAGE) {
      setGoogTransCookie(currentLanguage);
    }

    ensureTranslateContainer();

    const initGoogleElement = () => {
      if (!window.google?.translate?.TranslateElement) return;
      const container = ensureTranslateContainer();
      if (!container) return;
      if (container.childElementCount === 0) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: DEFAULT_LANGUAGE,
            includedLanguages: SUPPORTED_LANGUAGE_CODES,
            autoDisplay: false,
          },
          GOOGLE_CONTAINER_ID
        );
      }
      setIsReady(true);

      const targetLang = pendingLangRef.current || currentLanguage;
      if (targetLang && targetLang !== DEFAULT_LANGUAGE) {
        scheduleApply(targetLang);
      }
    };

    window.googleTranslateElementInit = initGoogleElement;

    if (window.google?.translate?.TranslateElement) {
      initGoogleElement();
    } else if (!document.getElementById(GOOGLE_SCRIPT_ID)) {
      const script = document.createElement("script");
      script.id = GOOGLE_SCRIPT_ID;
      script.src =
        "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      script.onerror = () => {
        setIsTranslating(false);
      };
      document.head.appendChild(script);
    }

    return () => {
      if (retryTimerRef.current) {
        clearInterval(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
    // Initialize Google Translate once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disableScriptLoad]);

  const changeLanguage = useCallback(
    (nextCode) => {
      const valid = getLanguageByCode(nextCode);
      const targetCode = valid.code;

      try {
        localStorage.setItem(STORAGE_KEY, targetCode);
      } catch {
        // ignore storage errors
      }

      if (targetCode === DEFAULT_LANGUAGE) {
        pendingLangRef.current = null;
        if (retryTimerRef.current) {
          clearInterval(retryTimerRef.current);
          retryTimerRef.current = null;
        }
        clearGoogTransCookie();
        const combo =
          typeof document !== "undefined"
            ? document.querySelector(".goog-te-combo")
            : null;
        const wasTranslated =
          currentLanguage !== DEFAULT_LANGUAGE ||
          (typeof document !== "undefined" &&
            (document.documentElement.classList.contains("translated-ltr") ||
              document.documentElement.classList.contains("translated-rtl"))) ||
          Boolean(combo && combo.value && combo.value !== DEFAULT_LANGUAGE);

        setCurrentLanguage(DEFAULT_LANGUAGE);
        setIsTranslating(false);

        if (wasTranslated) {
          onReload();
        }
        return;
      }

      setCurrentLanguage(targetCode);
      setGoogTransCookie(targetCode);
      setIsTranslating(true);
      scheduleApply(targetCode);
    },
    [currentLanguage, onReload, scheduleApply]
  );

  return (
    <TranslationContext.Provider
      value={{
        currentLanguage,
        currentLanguageInfo: getLanguageByCode(currentLanguage),
        languages: SUPPORTED_LANGUAGES,
        isReady,
        isTranslating,
        changeLanguage,
      }}
    >
      {children}
    </TranslationContext.Provider>
  );
}

const FALLBACK_CONTEXT = {
  currentLanguage: DEFAULT_LANGUAGE,
  currentLanguageInfo: getLanguageByCode(DEFAULT_LANGUAGE),
  languages: SUPPORTED_LANGUAGES,
  isReady: false,
  isTranslating: false,
  changeLanguage: () => {},
};

export const useTranslation = () => useContext(TranslationContext) ?? FALLBACK_CONTEXT;
