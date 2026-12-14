import type { ReactNode } from "react";

export const inputClass =
  "mt-2 w-full rounded-xl border border-zinc-500 bg-white px-4 text-sm text-neutral-800 placeholder:text-zinc-500 aria-[invalid=true]:border-red-700";

type TextFieldProps = {
  name: string;
  label: string;
  defaultValue?: string | null;
  hint?: string;
  type?: "text" | "email" | "url";
  autoComplete?: string;
  required?: boolean;
  maxLength?: number;
  multiline?: boolean;
  placeholder?: string;
};

/** A labelled text input. Its hint is read out with it (aria-describedby). */
export function TextField({ name, label, defaultValue, hint, type = "text", autoComplete, required, maxLength, multiline, placeholder }: TextFieldProps) {
  const id = `field-${name}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const common = {
    id,
    name,
    defaultValue: defaultValue ?? "",
    required,
    maxLength,
    placeholder,
    "aria-describedby": hintId,
  };
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-neutral-800">
        {label}
        {!required && <span className="font-normal text-zinc-600"> (optional)</span>}
      </label>
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-zinc-600">
          {hint}
        </p>
      )}
      {multiline ? (
        <textarea {...common} rows={4} className={`${inputClass} py-3`} />
      ) : (
        <input {...common} type={type} autoComplete={autoComplete} className={`${inputClass} h-12`} />
      )}
    </div>
  );
}

type ToggleProps = {
  name: string;
  label: string;
  description?: ReactNode;
  defaultChecked: boolean;
  disabled?: boolean;
};

/**
 * An on/off setting: a real checkbox announced as a switch, so it works with the keyboard
 * (Tab, Space) and screen readers read "on" or "off".
 */
export function Toggle({ name, label, description, defaultChecked, disabled }: ToggleProps) {
  const id = `toggle-${name}`;
  const descriptionId = description ? `${id}-description` : undefined;
  return (
    <div className="flex items-start justify-between gap-5 py-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-bold text-neutral-800">
          {label}
        </label>
        {description && (
          <p id={descriptionId} className="mt-1 text-xs leading-5 text-zinc-600">
            {description}
          </p>
        )}
      </div>
      <span className="relative inline-flex shrink-0">
        <input
          id={id}
          name={name}
          type="checkbox"
          role="switch"
          defaultChecked={defaultChecked}
          disabled={disabled}
          aria-describedby={descriptionId}
          className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
        <span
          aria-hidden="true"
          className="block h-7 w-12 rounded-full border-2 border-zinc-500 bg-zinc-200 transition-colors peer-checked:border-brand peer-checked:bg-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-disabled:opacity-50"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1 top-1 size-5 rounded-full bg-white shadow ring-1 ring-zinc-500 transition-transform peer-checked:translate-x-5 peer-checked:ring-brand"
        />
      </span>
    </div>
  );
}
