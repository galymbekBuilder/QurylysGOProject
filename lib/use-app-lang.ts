import { useStore } from "./store";
import type { AppLang } from "./i18n";

export function useAppLang(): AppLang {
  return useStore((s) => s.profile?.language ?? s.preferredLanguage);
}
