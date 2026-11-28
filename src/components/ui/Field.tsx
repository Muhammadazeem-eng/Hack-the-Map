import { CircleAlert } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const controlClasses = (error?: string) =>
  cn(
    "min-h-12 w-full rounded-xl border-2 bg-card px-3 py-2 text-foreground",
    error ? "border-danger" : "border-border",
  );

type WrapperProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: (describedBy: string | undefined) => ReactNode;
};

/** Label, optional help text and an announced error around any form control. */
function FieldWrapper({ id, label, hint, error, required, className, children }: WrapperProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="font-bold">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {hint ? (
        <p id={hintId} className="text-base text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {children(describedBy)}
      {error ? (
        <p id={errorId} role="alert" className="flex items-start gap-2 font-bold text-danger">
          <CircleAlert aria-hidden="true" className="mt-1 size-5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

type Common = { id: string; label: string; hint?: string; error?: string };

type FieldProps = Omit<ComponentProps<"input">, "id"> & Common;

export function Field({ id, label, hint, error, className, required, ...props }: FieldProps) {
  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error} required={required} className={className}>
      {(describedBy) => (
        <input
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={controlClasses(error)}
          {...props}
        />
      )}
    </FieldWrapper>
  );
}

type TextareaProps = Omit<ComponentProps<"textarea">, "id"> & Common;

export function TextareaField({ id, label, hint, error, className, required, rows = 3, ...props }: TextareaProps) {
  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error} required={required} className={className}>
      {(describedBy) => (
        <textarea
          id={id}
          rows={rows}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={controlClasses(error)}
          {...props}
        />
      )}
    </FieldWrapper>
  );
}

type SelectProps = Omit<ComponentProps<"select">, "id"> & Common;

export function SelectField({ id, label, hint, error, className, required, children, ...props }: SelectProps) {
  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error} required={required} className={className}>
      {(describedBy) => (
        <select
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={controlClasses(error)}
          {...props}
        >
          {children}
        </select>
      )}
    </FieldWrapper>
  );
}
