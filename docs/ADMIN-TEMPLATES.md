# Administrative templates

The Administrative Templates preview loads thirty-four configurations across reporting, collaboration, monitoring, commerce, content and operations. It exercises collection, summary and settings layouts with a distinct bilingual title, record identity and context for every screen. All displayed records are synthetic.

## Host entry points

- `packages/admin-templates/catalog.ts` provides supported template IDs and their presentation metadata.
- `AdminTemplate` receives the ID, locale and a `TemplateService`. In service mode, pass a stable scoped key that changes with the product session or organization. This remounts and clears local view data when scope changes.
- The host-provided fetch function can report an error, return no records, or provide a read-authorized record list, optional source and timestamp. Canceled replies are ignored.
- The acknowledgment interface demonstrates explicit confirmation. The host service owns record-level and organization-level authorization. Provide the feature only for templates that use it.

These configurations give consumers page structure, filters, record details, empty/error states and a typed service boundary. Domain-specific mutations such as production billing, deployment, login, webhooks and backup remain separate integrations. They require dedicated adapters and acceptance before enabling live product workflows.

## Response lifecycle

Template adapters can report partial or stale data and an optional timestamp. A typed service error distinguishes denied, offline, invalid and unavailable requests. The loading view can cancel its request. Replaced scope or route selections abort pending work and ignore late replies. The adapter must honor the AbortSignal and enforce scope, permissions and record ownership when it receives a mutation. Stale and unavailable records cannot be acknowledged from the shared view. A denied response offers no retry action until scope or permissions change.

The built-in preview offers isolated synthetic scenarios for these states.
