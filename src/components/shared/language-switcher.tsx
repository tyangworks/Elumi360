"use client";

import { setLocale } from "@/lib/i18n/actions";
import type { Locale } from "@/lib/i18n/locales";
import type { Messages } from "@/lib/i18n/messages";

export function LanguageSwitcher({
  locale,
  messages,
}: {
  locale: Locale;
  messages: Messages;
}) {
  return (
    <form
      action={setLocale}
      className="flex items-center gap-2"
      onSubmit={(event) => {
        const next = event.currentTarget.elements.namedItem("next");
        if (next instanceof HTMLInputElement)
          next.value =
            window.location.pathname +
            (/^\/(provider(\/|$)|sign-(in|up)(\/|$))/.test(
              window.location.pathname,
            )
              ? window.location.search
              : "");
      }}
    >
      <label className="sr-only" htmlFor="language-locale">
        {messages.language}
      </label>
      <input type="hidden" name="next" value="/" />
      <select
        id="language-locale"
        name="locale"
        defaultValue={locale}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="border-border bg-surface min-h-10 rounded-md border px-2 text-sm"
      >
        <option value="en">{messages.languageEnglish}</option>
        <option value="zh">{messages.languageChinese}</option>
        <option value="fr">{messages.languageFrench}</option>
      </select>
      <button type="submit" className="sr-only">
        {messages.language}
      </button>
    </form>
  );
}
