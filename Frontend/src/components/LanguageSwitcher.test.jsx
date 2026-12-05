import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LanguageSwitcher from "./LanguageSwitcher";
import FloatingLanguageButton from "./FloatingLanguageButton";
import { TranslationProvider } from "../context/TranslationContext";
import { SUPPORTED_LANGUAGES } from "../constants/languages";

function clearCookies() {
  document.cookie.split(";").forEach((cookie) => {
    const eqPos = cookie.indexOf("=");
    const name = eqPos > -1 ? cookie.slice(0, eqPos).trim() : cookie.trim();
    if (name) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    }
  });
}

function createMockGoogleCombo() {
  const select = document.createElement("select");
  select.className = "goog-te-combo";
  SUPPORTED_LANGUAGES.forEach((lang) => {
    const option = document.createElement("option");
    option.value = lang.code;
    option.textContent = lang.label;
    select.appendChild(option);
  });
  document.body.appendChild(select);
  return select;
}

describe("LanguageSwitcher & TranslationProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    clearCookies();
    document.documentElement.className = "";
  });

  afterEach(() => {
    cleanup();
    document.querySelectorAll(".goog-te-combo").forEach((el) => el.remove());
  });

  it("defaults to English and shows all 14 tourist languages when opened", () => {
    render(
      <TranslationProvider disableScriptLoad>
        <LanguageSwitcher />
      </TranslationProvider>
    );

    const trigger = screen.getByRole("button", {
      name: /Select language \(current: English\)/i,
    });
    expect(trigger.textContent).toContain("EN");
    expect(trigger.closest("[translate='no']")).not.toBeNull();
    expect(trigger.closest(".notranslate")).not.toBeNull();

    fireEvent.click(trigger);

    const listbox = screen.getByRole("listbox", { name: "Available languages" });
    expect(listbox).toBeInTheDocument();
    const listboxScope = within(listbox);

    expect(listboxScope.getAllByRole("option")).toHaveLength(SUPPORTED_LANGUAGES.length);
    SUPPORTED_LANGUAGES.forEach((lang) => {
      expect(
        listboxScope.getByRole("option", {
          name: new RegExp(lang.nativeLabel, "i"),
        })
      ).toBeInTheDocument();
    });
  });

  it("switches to a selected language, sets googtrans cookie, and triggers .goog-te-combo", () => {
    const combo = createMockGoogleCombo();
    const changeSpy = vi.fn();
    combo.addEventListener("change", changeSpy);

    render(
      <TranslationProvider disableScriptLoad>
        <LanguageSwitcher />
      </TranslationProvider>
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Select language/i })
    );
    fireEvent.click(screen.getByRole("option", { name: /Français/i }));

    expect(localStorage.getItem("preferred_language")).toBe("fr");
    expect(document.cookie).toContain("googtrans=/en/fr");
    expect(combo.value).toBe("fr");
    expect(changeSpy).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", { name: /Select language \(current: French\)/i })
    ).toBeInTheDocument();
  });

  it("clears googtrans cookie and triggers reload when reverting back to English", () => {
    createMockGoogleCombo();
    localStorage.setItem("preferred_language", "de");
    document.cookie = "googtrans=/en/de; path=/";
    const onReload = vi.fn();

    render(
      <TranslationProvider disableScriptLoad onReload={onReload}>
        <LanguageSwitcher />
      </TranslationProvider>
    );

    expect(
      screen.getByRole("button", { name: /Select language \(current: German\)/i })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Select language/i })
    );
    const listbox = screen.getByRole("listbox", { name: "Available languages" });
    fireEvent.click(within(listbox).getByRole("option", { name: /English/i }));

    expect(localStorage.getItem("preferred_language")).toBe("en");
    expect(document.cookie).not.toContain("googtrans=/en/de");
    expect(onReload).toHaveBeenCalledTimes(1);
  });

  it("closes the dropdown on Escape key or outside click", () => {
    render(
      <TranslationProvider disableScriptLoad>
        <div>
          <LanguageSwitcher />
          <button type="button">Outside</button>
        </div>
      </TranslationProvider>
    );

    const trigger = screen.getByRole("button", { name: /Select language/i });
    fireEvent.click(trigger);
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();

    fireEvent.click(trigger);
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("renders circular floating button with upward dropdown when variant is fab", () => {
    render(
      <TranslationProvider disableScriptLoad>
        <LanguageSwitcher variant="fab" />
      </TranslationProvider>
    );

    const trigger = screen.getByRole("button", {
      name: /Select language \(current: English\)/i,
    });
    expect(trigger.className).toContain("rounded-full");
    expect(trigger.className).toContain("w-12");
    expect(trigger.className).toContain("h-12");
    expect(trigger.className).toContain("bg-sacramento");

    fireEvent.click(trigger);
    const listbox = screen.getByRole("listbox", { name: "Available languages" });
    expect(listbox.className).toContain("bottom-full");
  });

  it("renders FloatingLanguageButton on public and customer routes, but hides it on home and admin", () => {
    const renderAt = (path) => {
      cleanup();
      render(
        <MemoryRouter initialEntries={[path]}>
          <TranslationProvider disableScriptLoad>
            <FloatingLanguageButton />
          </TranslationProvider>
        </MemoryRouter>
      );
    };

    renderAt("/booking");
    expect(screen.getByRole("button", { name: /Select language/i })).toBeInTheDocument();

    renderAt("/user/dashboard");
    expect(screen.getByRole("button", { name: /Select language/i })).toBeInTheDocument();

    renderAt("/");
    expect(screen.queryByRole("button", { name: /Select language/i })).toBeNull();

    renderAt("/admin/dashboard");
    expect(screen.queryByRole("button", { name: /Select language/i })).toBeNull();
  });
});
