import { router } from '@inertiajs/core';
import type { NavigationAdapter } from '@nexvary/admin';

export function createInertiaNavigation(active: string, routes: Readonly<Record<string, string>>, visit = router.visit.bind(router)): NavigationAdapter {
  return {
    active,
    navigate(id) {
      const href = Object.hasOwn(routes, id) ? routes[id] : undefined;
      if (href && /^\/(?!\s|\/|\\)[^\\\r\n]*$/.test(href)) visit(href);
    },
  };
}
