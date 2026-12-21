"use client";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DISTRICTS, getUpazilasForDistrict, districtLabel, upazilaLabel } from "@/lib/geography";
import { cn } from "@/lib/utils";

const LABEL_CLASSES = "text-[0.83rem] font-semibold text-foreground";
const TRIGGER_CLASSES =
  "h-11 w-full rounded-lg border-input bg-card px-3.5 text-[0.95rem] shadow-[0_1px_2px_rgba(34,30,29,0.03)] data-[placeholder]:text-muted-foreground/65 disabled:bg-muted/60 disabled:opacity-100";

interface LocationFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  error?: string;
}

export function DistrictSelectField({
  id,
  value,
  onChange,
  onBlur,
  disabled = false,
  error,
}: LocationFieldProps) {
  const hasLegacyValue = value.length > 0 && !DISTRICTS.includes(value);

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id} className={LABEL_CLASSES}>
        District
      </FieldLabel>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger
          id={id}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(TRIGGER_CLASSES, error && "border-destructive")}
        >
          <SelectValue placeholder="Select district" />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {hasLegacyValue ? (
            <SelectItem value={value}>{value}</SelectItem>
          ) : null}
          {DISTRICTS.map((district) => (
            <SelectItem key={district} value={district}>
              {districtLabel(district)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError
        id={`${id}-error`}
        errors={error ? [{ message: error }] : undefined}
      />
    </Field>
  );
}

export function UpazilaSelectField({
  id,
  value,
  district,
  onChange,
  onBlur,
  disabled = false,
  error,
}: LocationFieldProps & { district: string }) {
  const upazilas = getUpazilasForDistrict(district);
  const noDistrict = upazilas.length === 0;
  const hasLegacyValue =
    value.length > 0 && !upazilas.some((upazila) => upazila === value);

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id} className={LABEL_CLASSES}>
        Upazila
      </FieldLabel>
      <Select
        value={value}
        onValueChange={onChange}
        disabled={disabled || noDistrict}
      >
        <SelectTrigger
          id={id}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(TRIGGER_CLASSES, error && "border-destructive")}
        >
          <SelectValue
            placeholder={noDistrict ? "Select district first" : "Select upazila"}
          />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {hasLegacyValue ? (
            <SelectItem value={value}>{value}</SelectItem>
          ) : null}
          {upazilas.map((upazila) => (
            <SelectItem key={upazila} value={upazila}>
              {upazilaLabel(district, upazila)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError
        id={`${id}-error`}
        errors={error ? [{ message: error }] : undefined}
      />
    </Field>
  );
}
