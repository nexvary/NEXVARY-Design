import type { ComponentProps } from 'react';
import type { AdminShell } from '@nexvary/admin';
import type { AuthAdapter } from '@nexvary/auth-ui';
import type { ChartCard } from '@nexvary/charts';
import type { Input } from '@nexvary/forms';
import type { Locale } from '@nexvary/i18n';
import type { AdminIconName } from '@nexvary/icons';
import type { createInertiaNavigation } from '@nexvary/inertia';
import type { TableQuery } from '@nexvary/tables';
import type { Theme } from '@nexvary/tokens';
import type { NxCard } from '@nexvary/ui';

export type PackageContract = {
  shell: ComponentProps<typeof AdminShell>;
  authentication: AuthAdapter;
  chart: ComponentProps<typeof ChartCard>;
  field: ComponentProps<typeof Input>;
  locale: Locale;
  icon: AdminIconName;
  navigation: ReturnType<typeof createInertiaNavigation>;
  table: TableQuery;
  theme: Theme;
  card: ComponentProps<typeof NxCard>;
};
