# ADR 0001 · Shared source packages and standalone preview

Accepted for P00–P01.

Keep reusable React and CSS sources within package directories, with a separate application hosting fixtures, routes and preference storage. Start with one lockfile and static build based on tools already present in the reference. Verify library entry points through clean consumer installs when packaging begins.

The arrangement preserves a small independent extraction and keeps product adapters optional. It means the current showcase build exercises library source directly. Package installability requires separate acceptance in P10.
