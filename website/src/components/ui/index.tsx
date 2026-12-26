// shadcn/ui-style components (FOSS pattern: copy-in components, cva variants).
import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes } from "react";
import { forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[var(--primary)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[var(--primary)] text-[#06222c] hover:brightness-110",
        secondary: "bg-[var(--surface-2)] text-[var(--text)] hover:bg-[#22415f]",
        outline: "border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-2)]",
        destructive: "bg-[#e36c5c] text-[#2b0b00] hover:brightness-110",
        ghost: "text-[var(--text)] hover:bg-[var(--surface-2)]",
        link: "text-[var(--primary)] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-6",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, ...props }, ref) => (
  <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
));
Button.displayName = "Button";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-xl border border-[var(--border)] bg-[var(--surface)]", className)} {...props} />;
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 pb-2", className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("font-semibold leading-tight text-[var(--text)]", className)} {...props} />;
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm text-[var(--dim)]", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 pt-2", className)} {...props} />;
}

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-[var(--border)] bg-[rgba(55,220,242,0.08)] px-2.5 py-0.5 text-xs font-semibold text-[var(--primary)]",
        className,
      )}
      {...props}
    />
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-soft,#10263a)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--dim)] focus-visible:outline-2 focus-visible:outline-[var(--primary)]",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "h-9 rounded-lg border border-[var(--border)] bg-[#10263a] px-2 text-sm text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--primary)] cursor-pointer",
      className,
    )}
    {...props}
  />
));
Select.displayName = "Select";

// Accessible toggle group (rigor toggles) with roving focus via native buttons.
export interface ToggleOption<T extends string> {
  value: T;
  label: string;
  title?: string;
}

export function ToggleGroup<T extends string>({
  options, value, onChange, ariaLabel, className,
}: {
  options: ToggleOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className={cn("inline-flex rounded-lg border border-[var(--border)] p-0.5", className)}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          title={opt.title}
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[var(--primary)] cursor-pointer",
            value === opt.value ? "bg-[var(--primary)] text-[#06222c]" : "text-[var(--dim)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
