import { CircleAlert } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type FieldProps = Omit<ComponentProps<"input">, "id"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

/** A text input with a visible label, optional help text and an announced error. */
export function Field({ id, label, hint, error, className, required, ...props }: FieldProps) {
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
      <input
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          "min-h-12 rounded-xl border-2 bg-card px-3 py-2 text-foreground",
          error ? "border-danger" : "border-border",
        )}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="flex items-start gap-2 font-bold text-danger">
          <CircleAlert aria-hidden="true" className="mt-1 size-5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
