import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe, Loader2 } from "lucide-react";
import { useTranslation } from "../context/TranslationContext";

export default function LanguageSwitcher({
  isScrolled = false,
  variant = "solid",
  align = "right",
  placement,
  className = "",
}) {
  const {
    currentLanguage,
    currentLanguageInfo,
    languages,
    isTranslating,
    changeLanguage,
  } = useTranslation();

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const isFab = variant === "fab";
  const resolvedPlacement = placement || (isFab ? "top" : "bottom");

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const getButtonStyle = () => {
    if (isFab) {
      return "w-12 h-12 min-w-[48px] min-h-[48px] bg-sacramento hover:bg-sacramento-600 text-white rounded-full flex flex-col items-center justify-center transition-all duration-300 shadow-xl";
    }
    if (variant === "glass") {
      return "h-7 sm:h-8 px-2 sm:px-2.5 gap-1 sm:gap-1.5 rounded-full border border-white/25 bg-black/35 text-white hover:bg-black/50 backdrop-blur-md shadow-sm inline-flex items-center text-[11px] sm:text-xs font-bold tracking-wide";
    }
    if (variant === "transparent") {
      return `h-7 sm:h-8 px-2 sm:px-2.5 gap-1 sm:gap-1.5 rounded-full border inline-flex items-center text-[11px] sm:text-xs font-bold tracking-wide ${
        isScrolled
          ? "border-slate-200/90 bg-white/80 text-slate-700 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          : "border-white/25 bg-white/10 text-white hover:bg-white/20 backdrop-blur-md"
      }`;
    }
    return "h-7 sm:h-8 px-2 sm:px-2.5 gap-1 sm:gap-1.5 rounded-full border border-slate-200/90 bg-white/90 text-slate-700 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700 shadow-sm inline-flex items-center text-[11px] sm:text-xs font-bold tracking-wide";
  };

  const handleSelect = (code) => {
    setIsOpen(false);
    changeLanguage(code);
  };

  return (
    <div
      ref={containerRef}
      translate="no"
      className={`notranslate relative inline-flex ${className}`}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={`Select language (current: ${currentLanguageInfo.label})`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        title={`Change language (${currentLanguageInfo.label})`}
        className={`transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-castleton/50 ${getButtonStyle()}`}
      >
        {isTranslating ? (
          <Loader2 size={isFab ? 17 : 13} className="animate-spin shrink-0" />
        ) : (
          <Globe size={isFab ? 17 : 13} className="shrink-0" />
        )}
        <span
          className={`uppercase ${
            isFab
              ? "mt-0.5 text-[9px] font-extrabold leading-none tracking-wider"
              : ""
          }`}
        >
          {currentLanguageInfo.short}
        </span>
        {!isFab && (
          <ChevronDown
            size={12}
            className={`hidden sm:inline-block transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        )}
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Available languages"
          className={`notranslate absolute z-[60] w-60 rounded-2xl border border-[#dfe8dc] bg-[#fffdf9]/95 p-1.5 shadow-[0_20px_40px_rgba(20,52,38,0.18)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 ${
            resolvedPlacement === "top" ? "bottom-full mb-3" : "top-full mt-2"
          } ${align === "left" ? "left-0" : "right-0"}`}
        >
          <div className="px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1 flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Language
            </span>
            <span className="text-[10px] font-semibold text-sacramento dark:text-emerald-400">
              {currentLanguageInfo.nativeLabel}
            </span>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-0.5 pr-0.5">
            {languages.map((lang) => {
              const isSelected = lang.code === currentLanguage;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(lang.code)}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-all ${
                    isSelected
                      ? "bg-[#edf7ef] text-[#1b5d3d] font-bold dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "text-slate-700 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`inline-flex w-7 shrink-0 items-center justify-center rounded-md py-0.5 text-[10px] font-extrabold uppercase ${
                        isSelected
                          ? "bg-sacramento text-white dark:bg-emerald-600"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {lang.short}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="truncate font-semibold leading-tight">
                        {lang.nativeLabel}
                      </span>
                      {lang.nativeLabel !== lang.label && (
                        <span className="truncate text-[10px] text-slate-400 dark:text-slate-500">
                          {lang.label}
                        </span>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <Check
                      size={14}
                      className="shrink-0 text-sacramento dark:text-emerald-400"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
