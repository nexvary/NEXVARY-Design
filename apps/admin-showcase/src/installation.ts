import type { DiagnosticsAdapter } from '../../../packages/security-diagnostics/diagnostics';
import type { TemplateService } from '@nexvary/admin';
import type { Locale } from '@nexvary/i18n';
import type { Theme } from '@nexvary/tokens';

export type FullInstallation = {
  locale: Locale;
  theme: Theme;
  clock: { timeZone: string; hourCycle: 'h12' | 'h23' };
  channel: 'stable' | 'beta' | 'development' | 'enterprise';
  diagnostics?: readonly DiagnosticsAdapter[];
  templates?: TemplateService;
};

// The application entry sets these defaults before the first render. Saved preferences take precedence.
export let installation: FullInstallation | undefined;
export function configureInstallation(settings: FullInstallation) {
  installation = settings;
}
