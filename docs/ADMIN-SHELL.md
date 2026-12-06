# Admin shell

`AdminShell` receives the brand, typed navigation groups, a router adapter, optional permissions, and topbar/footer content. Use a real `href` for every link so open-in-new-tab and platform shortcuts retain their usual browser behavior. The router adapter exposes the active link ID and an action that navigates to a new one.

```tsx
<AdminShell
  brand={<strong>Sample console</strong>}
  groups={[{
    label: 'Workspace',
    links: [{
      id: 'reports',
      label: 'Reports',
      href: '/reports',
      icon: <ReportsIcon />,
      requires: 'reports.read',
    }],
  }]}
  navigation={{ active: 'reports', navigate: setRoute }}
  permissions={new Set(['reports.read'])}
  title="Reports"
  navigationLabel="Navigation"
  closeLabel="Close"
  skipLabel="Skip to content"
>
  <ReportsPage />
</AdminShell>
```

The desktop sidebar supports compact mode and nested navigation. Small screens use a native modal drawer. `Ctrl/⌘ + K` opens search, which uses the same capability-filtered links as the sidebar. Arrow keys move into or through the results. Escape closes the active modal and restores focus. Use `actions` for contextual controls and host-supplied organization, workspace, account and notification integrations.

The showcase demonstrates organization/workspace switching with two mock organizations, a localized notification and read state, profile details, appearance, and fullscreen handling. The host stores only locale, appearance, and explicit sidebar state on the device. The example capability prevents discovery through navigation. Any product endpoint still enforces the corresponding permission and organization boundary.
