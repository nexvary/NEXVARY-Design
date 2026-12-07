import { useState } from 'react';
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

function Demo() {
  const [active, setActive] = useState('workspace');
  const routes = [
    { id: 'workspace', label: 'Sample workspace', href: '#workspace', icon: <AdminIcon name="overview" /> },
    { id: 'settings', label: 'Display settings', href: '#settings', icon: <AdminIcon name="settings" /> },
  ];
  return <AdminShell brand={<strong>Workspace sample</strong>} groups={[{ label: 'Workspace', links: routes }]}
    title={routes.find((route) => route.id === active)?.label ?? 'Workspace'} navigation={{ active, navigate: setActive }}
    backgroundImages={backgroundImages} navigationLabel="Workspace navigation" closeLabel="Close" skipLabel="Skip to content">
    <h1>{active === 'settings' ? 'Display settings' : 'Sample workspace'}</h1>
    <Card><Input label="Sample title" defaultValue="Workspace" /></Card>
  </AdminShell>;
}

createRoot(document.getElementById('root')!).render(<Demo />);
