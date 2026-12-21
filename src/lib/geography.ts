import { GEOCODE } from "./geocode-data";

/** Source labels come from Bangladesh GeoCode; stable values protect existing MongoDB records. */
const ordered = [...GEOCODE].sort((a, b) => a.label.localeCompare(b.label, "en"));
const districtMap = new Map(ordered.map(d => [d.value, d]));
export const DISTRICTS: readonly string[] = Object.freeze(ordered.map(d => d.value));
export const UPAZILAS_BY_DISTRICT: Readonly<Record<string, readonly string[]>> = Object.freeze(
  Object.fromEntries(ordered.map(d => [d.value, Object.freeze([...d.upazilas].sort((a, b) => a.label.localeCompare(b.label, "en")).map(u => u.value))])),
);
export function districtLabel(value: string): string {
  return districtMap.get(value)?.label ?? value;
}
export function upazilaLabel(district: string, value: string): string {
  return districtMap.get(district)?.upazilas.find(u => u.value === value)?.label ?? value;
}
export function getUpazilasForDistrict(district: string): readonly string[] {
  return isValidDistrict(district) ? UPAZILAS_BY_DISTRICT[district] ?? [] : [];
}
export function isValidDistrict(value: string): boolean {
  return districtMap.has(value);
}
export function isValidUpazilaForDistrict(upazila: string, district: string): boolean {
  return getUpazilasForDistrict(district).includes(upazila);
}
