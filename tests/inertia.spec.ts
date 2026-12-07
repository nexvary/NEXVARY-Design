import { expect, test } from '@playwright/test';
import { createInertiaNavigation } from '../packages/integrations/inertia/index';

test('Inertia navigation dispatches configured same-origin paths only', () => {
  const seen: unknown[] = [];
  const navigation = createInertiaNavigation('dashboard', {
    dashboard: '/admin',
    reports: '/admin/reports',
    outside: '//example.invalid',
    misplaced: '/\\example.invalid',
  }, (url) => { seen.push(url); });
  navigation.navigate('reports');
  navigation.navigate('outside');
  navigation.navigate('misplaced');
  navigation.navigate('constructor');
  expect(navigation.active).toBe('dashboard');
  expect(seen).toEqual(['/admin/reports']);
});
