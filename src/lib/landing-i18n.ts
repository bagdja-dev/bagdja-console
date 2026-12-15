export type LandingLocale = "id" | "en";

export const landingLocales: LandingLocale[] = ["id", "en"];

export const landingLocaleLabels: Record<LandingLocale, string> = {
  id: "Indonesia",
  en: "English",
};

export function isLandingLocale(value: string): value is LandingLocale {
  return landingLocales.includes(value as LandingLocale);
}

