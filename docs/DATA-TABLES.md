# Data tables

The Data table preview uses TanStack Table and synthetic accounts. It demonstrates global search, date and status filters, ordering and sizing columns, saved presentation settings, row selection, details, virtual rows, mock server pagination, and permission-controlled bulk actions and exports.

## Consumer boundary

Pass records for a local table, or a loader implementing `(query, signal) => Promise<{ rows, total }>` for server-operated tables. The query includes search, filters, sort and pagination. The table sends an abort signal on changes and ignores canceled replies. Server-side sorting, filtering, scoping and column/record authorization belong to the service. Use stable unique row IDs and stable loader/column definitions.

The layout view persists only column order, visibility and widths under a host-supplied key. On restore, it ignores unknown IDs and out-of-range widths. The print action includes the current page and temporarily disables virtualization.

## Exports and bulk operations

The table submits requested column IDs, selected row IDs and the active query to a host callback. The callback selects authorized fields and records and returns data for serialization. UI visibility and the Boolean capability control the visible interface. The consuming backend makes the authorization decision again for every export or bulk operation, including tenant and row scope.

CSV wraps every field, doubles embedded quotation marks, and prefixes potentially formula-like text. The draft tests explicit formula prefixes, quote escaping and authorized CSV/JSON downloads with synthetic data. Treat any spreadsheet workflow that rewrites cells as an additional consumer risk.
