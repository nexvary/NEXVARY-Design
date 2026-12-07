import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { AdminShell } from '@nexvary/admin';
import { AdminIcon } from '@nexvary/icons';
import { createInertiaNavigation } from '@nexvary/inertia';
import '@nexvary/tokens/theme.css';
import '@nexvary/admin/styles.css';

const routes = { workspace: '/', reports: '/reports' };

function Console({ title, section }: { title: string; section: string }) {
  const links = [
    { id: 'workspace', label: 'Workspace', href: routes.workspace, icon: <AdminIcon name="overview" /> },
    { id: 'reports', label: 'Reports', href: routes.reports, icon: <AdminIcon name="audit" /> },
  ];
  return <AdminShell brand={<strong>NEXVARY integration</strong>} groups={[{ label: 'Example', links }]}
    navigation={createInertiaNavigation(section, routes)} title={title} navigationLabel="Example navigation"
    closeLabel="Close" skipLabel="Skip to content">
    <h1>{title}</h1><p>Simulated data.</p>
  </AdminShell>;
}

void createInertiaApp({
  resolve: () => Console,
  setup({ el, App, props }) { if (el) createRoot(el).render(<App {...props} />); },
});
