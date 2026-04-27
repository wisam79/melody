/**
 * Normalizes Arabic/Indic digits to standard Western digits.
 */
export function normalizeDigits(str: string): string {
  if (!str) return str;
  return str.replace(/[٠-٩]/g, d => '0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)])
            .replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
}
