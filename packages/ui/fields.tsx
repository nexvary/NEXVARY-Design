import { Icon } from '@nexvary/icons';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { DayPicker, formatDay, labelDayButton } from 'react-day-picker';

type Option = { value: string; label: string; disabled?: boolean };

export function Button({ loading, loadingLabel, variant = 'secondary', children, disabled, type = 'button', className, ...props }:
  ComponentProps<'button'> & { loading?: boolean; loadingLabel?: string; variant?: 'primary' | 'secondary' | 'danger' }) {
  return <button {...props} type={type} className={`nx-control-button ${className ?? ''}`} data-variant={variant}
    disabled={disabled || loading} aria-busy={loading || undefined}>
    {loading ? loadingLabel ?? children : children}
  </button>;
}

type FieldLabel = { label: string; error?: string };
type FieldAdornment = { labelIcon?: ReactNode };

export function Field({ label, error, labelIcon, children }: FieldLabel & FieldAdornment & { children: (id: string, describedBy: string | undefined) => ReactNode }) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  return <div className="nx-field">
    <label htmlFor={id}>{labelIcon}{label}</label>
    {children(id, errorId)}
    {error && <p id={errorId} className="nx-field-error">{error}</p>}
  </div>;
}

export function Input({ label, error, labelIcon, ...props }: FieldLabel & FieldAdornment & Omit<ComponentProps<'input'>, 'id'>) {
  return <Field label={label} error={error} labelIcon={labelIcon}>{(id, description) => <input {...props} id={id}
    aria-invalid={error ? true : props['aria-invalid']} aria-describedby={[props['aria-describedby'], description].filter(Boolean).join(' ') || undefined} />}</Field>;
}

export function Textarea({ label, error, ...props }: FieldLabel & Omit<ComponentProps<'textarea'>, 'id'>) {
  return <Field label={label} error={error}>{(id, description) => <textarea {...props} id={id}
    aria-invalid={error ? true : props['aria-invalid']} aria-describedby={[props['aria-describedby'], description].filter(Boolean).join(' ') || undefined} />}</Field>;
}

export function Select({ options, label, error, ...props }: FieldLabel & { options: readonly Option[] } &
  Omit<ComponentProps<'select'>, 'id' | 'multiple' | 'children'>) {
  return <Field label={label} error={error}>{(id, description) => <select {...props} id={id}
    aria-invalid={error ? true : props['aria-invalid']} aria-describedby={[props['aria-describedby'], description].filter(Boolean).join(' ') || undefined}>
    {options.map(({ value, label, disabled }) => <option key={value} value={value} disabled={disabled}>{label}</option>)}
  </select>}</Field>;
}

export function MultiSelect({ label, options, values, onChange, disabled }: {
  label: string;
  options: readonly Option[];
  values: readonly string[];
  onChange: (values: string[]) => void;
  disabled?: boolean;
}) {
  const selected = new Set(values);
  return <fieldset className="nx-option-group" disabled={disabled}>
    <legend>{label}</legend>
    {options.map((option) => <Checkbox key={option.value} label={option.label} disabled={option.disabled}
      checked={selected.has(option.value)}
      onChange={(event) => onChange(event.currentTarget.checked
        ? [...values, option.value] : values.filter((value) => value !== option.value))} />)}
  </fieldset>;
}

export function Checkbox({ label, mixed, ...props }: Omit<ComponentProps<'input'>, 'type' | 'ref'> & { label: string; mixed?: boolean }) {
  return <label className="nx-inline-field"><input {...props} type="checkbox" ref={(element) => {
    if (element) element.indeterminate = Boolean(mixed);
  }} />{label}</label>;
}

export function Radio({ legend, name, options, value, disabled, onChange }: {
  legend: string;
  name: string;
  options: readonly Option[];
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return <fieldset className="nx-option-group" disabled={disabled}><legend>{legend}</legend>
    {options.map((item) => <label className="nx-inline-field" key={item.value}><input type="radio" name={name}
      value={item.value} disabled={item.disabled} checked={value === item.value} onChange={() => onChange(item.value)} />{item.label}</label>)}
  </fieldset>;
}

export function Switch({ label, ...props }: Omit<ComponentProps<'input'>, 'type' | 'role'> & { label: string }) {
  return <label className="nx-inline-field nx-switch"><input type="checkbox" role="switch" {...props} />{label}</label>;
}

export function Slider(props: FieldLabel & Omit<ComponentProps<'input'>, 'type' | 'id'>) {
  return <Input {...props} type="range" />;
}

type SearchProps = FieldLabel & Omit<ComponentProps<'input'>, 'type' | 'id'>;
type SearchClear = { clearLabel: string; onClear: () => void; value: string };

export function SearchBox(props: SearchProps | (SearchProps & SearchClear)) {
  if (!('clearLabel' in props)) return <Input {...props} type="search" />;
  const { clearLabel, onClear, ...input } = props;
  return <div className="nx-search-clear">
    <Input {...input} type="search" className={['nx-search-input', input.className].filter(Boolean).join(' ')} />
    <Button disabled={!input.value || input.disabled} onClick={onClear}>{clearLabel}</Button>
  </div>;
}

export function DatePicker(props: FieldLabel & Omit<ComponentProps<'input'>, 'type' | 'id'>) {
  return <Input {...props} type="date" />;
}

export function DateRangePicker({ legend, startLabel, endLabel, value, onChange, rangeError, disabled }: {
  legend: string; startLabel: string; endLabel: string; rangeError: string; disabled?: boolean;
  value: { start: string; end: string };
  onChange: (value: { start: string; end: string }) => void;
}) {
  const error = value.start && value.end && value.start > value.end ? rangeError : undefined;
  return <fieldset className="nx-option-group" disabled={disabled}>
    <legend>{legend}</legend>
    <DatePicker label={startLabel} value={value.start} max={value.end || undefined}
      onChange={(event) => onChange({ ...value, start: event.target.value })} />
    <DatePicker label={endLabel} value={value.end} min={value.start || undefined} error={error}
      onChange={(event) => onChange({ ...value, end: event.target.value })} />
  </fieldset>;
}

export function Calendar(props: ComponentProps<typeof DayPicker>) {
  return <div className="nx-calendar"><DayPicker {...props} labels={{
    labelDayButton: (date, modifiers, options, library) => {
      const visibleDay = (props.formatters?.formatDay ?? formatDay)(date, options, library);
      return `${visibleDay}, ${labelDayButton(date, modifiers, options, library)}`;
    },
    ...props.labels,
  }} /></div>;
}

export function PasswordInput({ label, showLabel, hideLabel, ...props }: FieldLabel &
  Omit<ComponentProps<'input'>, 'type' | 'id'> & { showLabel: string; hideLabel: string }) {
  const [visible, setVisible] = useState(false);
  return <div className="nx-password">
    <Input {...props} label={label} type={visible ? 'text' : 'password'} />
    <Button onClick={() => setVisible(!visible)} disabled={props.disabled} aria-pressed={visible}><Icon name={visible ? 'lock' : 'eye'} size={16} /> {visible ? hideLabel : showLabel}</Button>
  </div>;
}

export function OTPInput({ digits = 6, ...props }: FieldLabel &
  Omit<ComponentProps<'input'>, 'type' | 'id' | 'maxLength'> & { digits?: number }) {
  return <Input {...props} type="text" dir="ltr" autoComplete="one-time-code" inputMode="numeric" pattern={`[0-9]{${digits}}`} maxLength={digits} />;
}

export function FileUpload({ label, acceptedTypes, maximumBytes, invalidFile, onFiles, disabled, multiple }: {
  label: string; acceptedTypes: readonly string[]; maximumBytes: number; invalidFile: string;
  onFiles: (files: readonly File[]) => void; disabled?: boolean; multiple?: boolean;
}) {
  const [error, setError] = useState(false);
  return <Input label={label} labelIcon={<><Icon name="upload" size={16} /> </>} error={error ? invalidFile : undefined} disabled={disabled} type="file"
    accept={acceptedTypes.join(',') || undefined} multiple={multiple} onChange={(event) => {
      const values = [...(event.currentTarget.files ?? [])];
      const valid = values.every((file) => file.size <= maximumBytes &&
        (!acceptedTypes.length || acceptedTypes.some((entry) => {
          if (entry.startsWith('.')) return file.name.toLowerCase().endsWith(entry.toLowerCase());
          if (entry.endsWith('/*')) return file.type.startsWith(entry.slice(0, -1));
          return file.type === entry;
        })));
      setError(!valid);
      if (!valid) event.currentTarget.value = '';
      onFiles(valid ? values : []);
    }} />;
}
