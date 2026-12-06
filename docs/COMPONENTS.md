# Shared component preview

Open **Component preview** in the showcase. The examples use synthetic values and adapt to the selected locale and theme. The catalog is loaded only when visited.

The source-level entry point is `packages/ui/index.ts`. Load the theme CSS and `packages/ui/components.css`. Calendar hosts also load `react-day-picker/style.css`. The preview uses system-native fields and Radix for focus, keyboard and overlay behavior. Set the document direction and pass localization labels through each component's props.

| Category | Components | Integration behavior |
| --- | --- | --- |
| Form primitives | Button, Input, Textarea, Select, MultiSelect, Checkbox, Radio, Switch, Slider, SearchBox | Use browser form semantics. Provide unique values and stable names. Controlled selection groups emit proposed values. Use a localized loading label when changing button text. |
| Dates and credentials | Calendar, DatePicker, DateRangePicker, PasswordInput, OTPInput, FileUpload | Calendar uses DayPicker locale/direction props. Native date inputs use ISO form values. A range must satisfy start ≤ end. Browser field validation and MIME/size checks are presentation aids; receiving services enforce validation. |
| Structural overlays | Dialog, Drawer, Sheet, ConfirmAction, Popover, Dropdown, Tooltip | Supply descriptive title/labels. Tooltip trigger is a focusable element. ConfirmAction keeps the dialog open while a callback is pending and exposes an error callback. |
| Navigation | Tabs, Accordion, Stepper, Timeline, TreeView | Use stable unique IDs and direction. Feed Timeline events in desired chronology. TreeView exposes roving keyboard focus with direction-aware expansion and selection. |
| Presentation | Card, Badge, Alert, Progress, Skeleton, Avatar, Toast, EmptyState, LoadingState, ErrorState | Keep label text available for semantic states. Skeleton is decorative, while LoadingState exposes a status announcement. |
| Developer tools | CopyButton, CodeViewer, JSONViewer | Clipboard feedback is localized; code and JSON are rendered as text. Avoid passing secrets to any preview or viewer. |

```tsx
<Input label="Project title" name="title" required />
<Dialog trigger="Inspect" title="Project details" description="Sample details" close="Close">
  <Badge tone="good">Ready</Badge>
</Dialog>
```

## Upstream evaluation

- Shadcn UI at `e4734c7c1a09272e5fad0713cee2b35979eedad4`: reviewed the button, dialog, select, calendar and OTP patterns. Reused upstream primitives where appropriate while retaining token-based styles and native typed inputs.
- Shadcn Admin at `de00d9aecf83d50a2aba9770fdf25c4811b39281`: reviewed the dialog and command approach, including focus and portal composition. The existing configured shell search continues to use native dialog semantics.
- Radix UI and React DayPicker are separately installed MIT dependencies. The build emits JavaScript notices under `dist/licenses/`. No upstream component source files were copied into the repository.
