import {
  allDistricts,
  upazilaNamesOf,
} from "@bangladeshi/bangladesh-address";

/**
 * Verified Bangladesh geography for profile and donation request selectors.
 * Sourced from @bangladeshi/bangladesh-address (64 districts, 496 upazilas);
 * the API validates with the same package.
 */
export const DISTRICTS: readonly string[] = Object.freeze(
  [...allDistricts()].sort((left, right) => left.localeCompare(right, "en")),
);

export const UPAZILAS_BY_DISTRICT: Readonly<Record<string, readonly string[]>> =
  Object.freeze(
    Object.fromEntries(
      DISTRICTS.map((district) => [
        district,
        Object.freeze(
          [...upazilaNamesOf(district)].sort((left, right) =>
            left.localeCompare(right, "en"),
          ),
        ),
      ]),
    ),
  );

export function getUpazilasForDistrict(
  district: string,
): readonly string[] {
  return UPAZILAS_BY_DISTRICT[district] ?? [];
}

export function isValidDistrict(value: string): boolean {
  return Object.prototype.hasOwnProperty.call(UPAZILAS_BY_DISTRICT, value);
}

export function isValidUpazilaForDistrict(
  upazila: string,
  district: string,
): boolean {
  return getUpazilasForDistrict(district).includes(upazila);
}
