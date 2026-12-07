import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { WorkflowData } from '../../../packages/admin/workflows/workflow-contract';
import { applySampleMutation, member, object, studio } from '../../../apps/admin-showcase/src/workflow-sample';

type Actor = { organization: string; workspace: string; write: boolean; publish: boolean; csrf: string };

export function workflowFixture(origin: () => string) {
  const actors = new Map<string, Actor>();
  const data = new Map([['north:studio', studio('North')], ['south:studio', studio('South')], ['north:archive', studio('Archive')]]);
  const audit: { scope: string; action: string; at: number }[] = [];
  function session(organization: string, workspace: string, write = true, publish = true) {
    const id = randomUUID();
    const csrf = randomUUID();
    actors.set(id, { organization, workspace, write, publish, csrf });
    return { id, csrf };
  }
  function record(scope: string, action: string) {
    audit.push({ scope, action, at: Date.now() });
  }

  function send(response: ServerResponse, status: number, result?: unknown) {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    response.end(result === undefined ? undefined : JSON.stringify(result));
  }

  async function handle(request: IncomingMessage, response: ServerResponse) {
    const id = request.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith('workflow='))?.slice(9);
    const actor = id && actors.get(id);
    if (!actor || request.method !== 'POST' || request.headers.origin !== origin() ||
      request.headers['x-csrf-token'] !== actor.csrf || request.headers['content-type'] !== 'application/json') {
      return send(response, 403);
    }
    let body = '';
    for await (const chunk of request) {
      body += chunk.toString();
      if (Buffer.byteLength(body) > 20_000) return send(response, 422);
    }
    const input: unknown = JSON.parse(body);
    if (!object(input) || !object(input.scope)) return send(response, 422);
    const scope = `${actor.organization}:${actor.workspace}`;
    if (input.scope.organization !== actor.organization || input.scope.workspace !== actor.workspace) {
      record(scope, 'scope-denied');
      return send(response, 403);
    }
    const store = data.get(scope);
    if (!store) return send(response, 403);
    if (member(input.read, ['roles', 'settings', 'content'])) return send(response, 200, store[input.read as keyof WorkflowData]);
    if (!object(input.mutation)) return send(response, 422);
    const status = applySampleMutation(store, input.mutation, actor, randomUUID);
    record(scope, status === 204 ? String(input.mutation.action) : 'mutation-rejected');
    return send(response, status);
  }

  return {
    session, audit,
    middleware(request: IncomingMessage, response: ServerResponse, next: () => void) {
      if (request.url !== '/fixture-workflows') return next();
      void handle(request, response).catch(() => { if (!response.headersSent) send(response, 422); });
    },
  };
}
