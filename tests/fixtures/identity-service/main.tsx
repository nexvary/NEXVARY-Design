import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthFlowCard, createSameOriginAuthAdapter, type AuthFlow } from '../../../packages/auth-ui/index';
import '../../../packages/tokens/theme.css';
import '../../../packages/ui/components.css';

const routes: AuthFlow[] = ['login', 'logout', 'challenge-mfa', 'recovery', 'forgot', 'reset'];

function Integration() {
  const [value, setValue] = useState<AuthFlow>('login');
  const [csrf, setCsrf] = useState<string>();
  useEffect(() => {
    const request = new AbortController();
    void fetch('/fixture-csrf', { credentials: 'same-origin', signal: request.signal })
      .then((response) => response.json())
      .then((data: { token: string }) => { if (!request.signal.aborted) setCsrf(data.token); });
    return () => request.abort();
  }, []);
  return <><h1>Account integration</h1>
    <label>Account workflow <select value={value} onChange={(event) => setValue(event.target.value as AuthFlow)}>
      {routes.map((route) => <option key={route}>{route}</option>)}
    </select></label>
    {csrf && <AuthFlowCard flow={value} locale="en" adapter={createSameOriginAuthAdapter({
      path: '/fixture-auth', csrf: () => csrf,
    })} />}
  </>;
}

createRoot(document.getElementById('root')!).render(<Integration />);
