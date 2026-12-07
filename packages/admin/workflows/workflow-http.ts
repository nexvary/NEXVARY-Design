import { WorkflowFailure, type AdministrativeWorkflows, type TemplateScope, type WorkflowData, type WorkflowMutation, type WorkflowName } from './workflow-contract';

export function createAdministrativeWorkflowClient(path: string, csrf: () => string, fetcher = fetch): AdministrativeWorkflows {
  if (!/^\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i.test(path)) throw new Error('Expected a same-origin workflow endpoint.');
  async function request(scope: TemplateScope, signal: AbortSignal, read?: WorkflowName, mutation?: WorkflowMutation) {
    const response = await fetcher(path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf() },
      credentials: 'same-origin', mode: 'same-origin', redirect: 'error', cache: 'no-store',
      body: JSON.stringify({ scope, read, mutation }), signal,
    });
    if (response.status === 401 || response.status === 403) throw new WorkflowFailure('denied');
    if (response.status === 422) throw new WorkflowFailure('invalid');
    if (response.status === 409) throw new WorkflowFailure('conflict');
    if (read) {
      if (response.status !== 200 || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '')) {
        throw new WorkflowFailure('unavailable');
      }
      return response.json();
    }
    if (response.status !== 204) throw new WorkflowFailure('unavailable');
    return undefined;
  }
  return {
    read<K extends WorkflowName>(scope: TemplateScope, read: K, signal: AbortSignal) {
      return request(scope, signal, read) as Promise<WorkflowData[K]>;
    },
    async mutate(scope, mutation, signal) { await request(scope, signal, undefined, mutation); },
  };
}
