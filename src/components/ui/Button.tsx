import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "danger" | "accent";

const base =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border-2 px-4 py-2 text-base font-bold transition-[transform,box-shadow,background-color] duration-150 disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<Variant, string> = {
  // Ink button with a maroon edge, as in the mock-ups.
  primary: "border-ink bg-ink text-on-ink font-heading shadow-[3px_3px_0_var(--color-primary)] hover:bg-foreground/90",
  secondary: "border-ink bg-card text-foreground hover:bg-surface",
  danger: "border-danger bg-card text-danger hover:bg-surface",
  accent: "border-primary bg-primary text-on-primary hover:bg-primary-hover",
};

export function buttonClasses(variant: Variant = "primary", className?: string) {
  return cn(base, variants[variant], className);
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant };

export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}

type ButtonLinkProps = {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
  /** Use a plain anchor for downloads and addresses outside the app. */
  external?: boolean;
};

export function ButtonLink({ href, variant = "primary", className, children, external }: ButtonLinkProps) {
  if (external) {
    return (
      <a href={href} className={buttonClasses(variant, className)}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={buttonClasses(variant, className)}>
      {children}
    </Link>
  );
}
