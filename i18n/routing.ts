import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["id"],
  defaultLocale: "id",

  localePrefix: "never"
});

export const LOCALE_COOKIE = "NEXT_LOCALE";
