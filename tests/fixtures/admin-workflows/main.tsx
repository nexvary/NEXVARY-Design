import { createRoot } from 'react-dom/client';
import { AdministrativeWorkflow } from '../../../packages/admin/workflows/view';
import { createAdministrativeWorkflowClient } from '../../../packages/admin/workflows/workflow-http';
import '../../../packages/tokens/theme.css';
import '../../../packages/ui/components.css';

const params = new URLSearchParams(location.search);
const workflow = params.get('view');
const locale = params.get('lang') === 'ar' ? 'ar' : 'en';
document.documentElement.lang = locale;
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
const client = createAdministrativeWorkflowClient('/fixture-workflows', () => (window as Window & { workflowCsrf?: string }).workflowCsrf ?? '');
createRoot(document.getElementById('root')!).render(<AdministrativeWorkflow
  workflow={workflow === 'settings' || workflow === 'content' ? workflow : 'roles'}
  scope={{ organization: params.get('org') ?? 'north', workspace: params.get('workspace') ?? 'studio' }}
  client={client} locale={locale} />);
