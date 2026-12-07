import { localPresetIds, runLocalDiagnostics } from './engine.mjs';

const scopeId = /^[a-z][a-z0-9-]{0,62}$/;
const allowed = new Set(localPresetIds);
const modes = ['local', 'agent'];

export class DiagnosticsAccessError extends Error {
  constructor(status) {
    super(status === 403 ? 'Diagnostics access denied.' : 'Diagnostics unavailable.');
    this.status = status;
  }
}

// The host gateway passes its authenticated request context. No identity, tenant
// credentials or agent endpoint comes from the caller-controlled input.
// agentFor resolves a tenant-bound handle after authenticated availability has
// been established, or returns undefined when the connection is unavailable.
export function createScopedDiagnosticsService({ authorize, io, agentFor, baselineFor = () => undefined }) {
  async function scope(context, input, signal) {
    signal.throwIfAborted();
    const { organization, workspace } = input ?? {};
    if (typeof organization !== 'string' || typeof workspace !== 'string' ||
      !scopeId.test(organization) || !scopeId.test(workspace)) {
      throw new DiagnosticsAccessError(403);
    }
    const grants = await authorize(context, { organization, workspace }, signal);
    signal.throwIfAborted();
    if (!grants || grants.organization !== organization || grants.workspace !== workspace ||
      typeof grants.tenant !== 'string' || !scopeId.test(grants.tenant)) {
      throw new DiagnosticsAccessError(403);
    }
    return grants;
  }

  function presets(grants, mode) {
    return Array.isArray(grants[mode]) ? [...new Set(grants[mode].filter((id) => allowed.has(id)))] : [];
  }

  return Object.freeze({
    async capabilities(context, input, signal) {
      const grants = await scope(context, input, signal);
      const agent = presets(grants, 'agent').length > 0 ? await agentFor?.(grants.tenant, signal) : undefined;
      signal.throwIfAborted();
      return { local: presets(grants, 'local'), agent: agent ? presets(grants, 'agent') : [] };
    },
    async run(context, input, signal) {
      if (!modes.includes(input?.mode) || !allowed.has(input?.preset)) throw new DiagnosticsAccessError(403);
      const { mode, preset } = input;
      const grants = await scope(context, input, signal);
      if (!presets(grants, mode).includes(preset)) throw new DiagnosticsAccessError(403);

      if (mode === 'local') {
        const report = await runLocalDiagnostics({ preset, authorized: true, io, signal,
          baseline: baselineFor(grants.tenant, preset) });
        signal.throwIfAborted();
        return { ...report, scope: 'local' };
      }

      const agent = await agentFor?.(grants.tenant, signal);
      if (!agent) throw new DiagnosticsAccessError(503);
      signal.throwIfAborted();
      const report = await agent.run(preset, signal);
      signal.throwIfAborted();
      if (report?.tenant !== grants.tenant || report.scope !== 'agent' || report.preset !== preset) {
        throw new DiagnosticsAccessError(403);
      }
      return { scope: 'agent', preset, startedAt: report.startedAt, durationMs: report.durationMs, checks: report.checks };
    },
  });
}
