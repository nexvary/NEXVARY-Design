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

## Roles, system settings and content workflows

`@nexvary/admin` exports `AdministrativeWorkflow`, the `AdministrativeWorkflows` service interface and `createAdministrativeWorkflowClient`. The component accepts `workflow`, `scope` (organization and workspace), `locale` and an authorized client. The showcase runs a labelled in-memory example. The workflow acceptance tests use a separate loopback service with two organizations, two workspaces, synthetic sessions and independent server-side authorization.

The HTTP adapter submits a same-origin JSON POST. The request includes `scope` and either `read` or `mutation`. For reads, return JSON with the corresponding `WorkflowData` shape and HTTP 200. Return HTTP 204 after a committed mutation. Return 401 or 403 for denied operations, 409 for a stale record version and 422 for invalid values. The application supplies the CSRF token from its own session. The backend is responsible for checking the authenticated actor's scope and permissions, SSOT data validation, version checks and an audit record for mutations. The same authorization must apply when a caller bypasses the UI.

Each CMS record has English and Arabic title/body values. Editing saves a draft. The service must enforce separate publication permissions when publishing or unpublishing. Preview renders plain text. Applications control their own storage, session lifetime and audit retention.
