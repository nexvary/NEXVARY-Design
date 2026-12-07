import { lazy, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminShell } from '@nexvary/admin';
import { AdminIcon } from '@nexvary/icons';
import { Card } from '@nexvary/ui';
import { Input } from '@nexvary/forms';
import '@nexvary/tokens/theme.css';
import '@nexvary/admin/styles.css';
import '@nexvary/ui/styles.css';

// A product can point the shell to its own assets under the same origin.
const backgroundImages = new URLSearchParams(location.search).has('productBrand')
  ? { day: '/product/day.webp', night: '/product/night.webp' }
  : undefined;

const AnalyticsExample = lazy(() => import('./analytics'));

function Demo() {
  const [active, setActive] = useState('workspace');
  const routes = [
    { id: 'workspace', label: 'Sample workspace', href: '#workspace', icon: <AdminIcon name="overview" /> },
    { id: 'settings', label: 'Display settings', href: '#settings', icon: <AdminIcon name="settings" /> },
    { id: 'analytics', label: 'Product analytics', href: '#analytics', icon: <AdminIcon name="audit" /> },
  ];
  return <AdminShell brand={<strong>Workspace sample</strong>} groups={[{ label: 'Workspace', links: routes }]}
    title={routes.find((route) => route.id === active)?.label ?? 'Workspace'} navigation={{ active, navigate: setActive }}
    backgroundImages={backgroundImages} navigationLabel="Workspace navigation" closeLabel="Close" skipLabel="Skip to content">
    <h1>{routes.find((route) => route.id === active)?.label ?? 'Sample workspace'}</h1>
    {active === 'analytics' ? <Suspense fallback={<p role="status">Loading analytics</p>}><AnalyticsExample /></Suspense>
      : <Card><Input label="Sample title" defaultValue="Workspace" /></Card>}
  </AdminShell>;
}

createRoot(document.getElementById('root')!).render(<Demo />);
