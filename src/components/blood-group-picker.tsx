"use client";

import { BLOOD_GROUPS } from "@/lib/blood";
import { cn } from "@/lib/utils";

/**
 * Accessible radio group presenting all eight blood groups. Works with
 * React Hook Form's `Controller` (value / onChange / onBlur).
 */
export function BloodGroupPicker({
  name,
  value,
  onChange,
  onBlur,
  disabled = false,
  invalid = false,
  describedBy,
  labelledBy,
}: {
  name: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  labelledBy?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={labelledBy ? undefined : "Blood group"}
      aria-labelledby={labelledBy}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className="grid grid-cols-4 gap-2"
    >
      {BLOOD_GROUPS.map((group) => {
        const checked = value === group;
        return (
          <label
            key={group}
            className={cn(
              "flex h-11 items-center justify-center rounded-lg border text-sm font-semibold tracking-wide transition-all select-none",
              "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40",
              checked
                ? "border-primary bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(111,19,34,0.28)]"
                : "border-input bg-card text-foreground hover:border-primary/45 hover:bg-accent",
              invalid && "border-destructive/70",
              disabled
                ? "cursor-not-allowed opacity-60"
                : "cursor-pointer",
            )}
          >
            <input
              type="radio"
              name={name}
              value={group}
              checked={checked}
              onChange={(event) => onChange(event.target.value)}
              onBlur={onBlur}
              disabled={disabled}
              className="sr-only"
            />
            {group}
          </label>
        );
      })}
    </div>
  );
}
