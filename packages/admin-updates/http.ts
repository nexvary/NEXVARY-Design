import { releaseChannels, type UpdateSource } from './center';

const version = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[a-z\d.-]+)?$/i;

export function createUpdateCheckSource(path: string, fetcher = fetch): UpdateSource {
  if (!/^\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i.test(path)) throw new Error('A root-relative update endpoint is required.');
  return {
    mode: 'service',
    async check(channel, signal) {
      if (!releaseChannels.includes(channel)) throw new Error('Release channel unavailable.');
      const request = await fetcher(path + '?' + new URLSearchParams({ channel }), {
        headers: { Accept: 'application/json' }, credentials: 'same-origin',
        redirect: 'error', mode: 'same-origin', cache: 'no-store', signal,
      });
      if (!request.ok || !request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
        throw new Error('Release proposal unavailable.');
      }
      const reply: unknown = await request.json();
      if (!reply || typeof reply !== 'object' || !('channel' in reply) || reply.channel !== channel ||
        !('installed' in reply) || typeof reply.installed !== 'string' || !version.test(reply.installed)) {
        throw new Error('Invalid release proposal.');
      }
      const available = 'available' in reply && typeof reply.available === 'string' && version.test(reply.available) ? reply.available : undefined;
      const notes = 'notes' in reply && typeof reply.notes === 'string' ? reply.notes.slice(0, 2000) : undefined;
      return { channel, installed: reply.installed, available, notes, maintenance: false, history: [], stages: {} };
    },
  };
}
