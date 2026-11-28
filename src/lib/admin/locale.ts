import "server-only";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, defaultLocale, isLocale, type Locale } from "../i18n/config";
import { getAdminDictionary } from "../i18n/admin";

export async function adminLocale(): Promise<Locale> {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : defaultLocale;
}

export async function adminT() {
  const locale = await adminLocale();
  return { locale, t: getAdminDictionary(locale) };
}
