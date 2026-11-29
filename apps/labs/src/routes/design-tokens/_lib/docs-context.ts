import { useOutletContext } from "react-router";
import type {
  ColorSchemePreference,
  NiwaBrand,
  ResolvedColorScheme,
} from "@niwa/ui/tokens";

export interface DocsContext {
  brand: NiwaBrand;
  schemePref: ColorSchemePreference;
  resolvedScheme: ResolvedColorScheme;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
}

export function useDocsContext(): DocsContext {
  return useOutletContext<DocsContext>();
}
