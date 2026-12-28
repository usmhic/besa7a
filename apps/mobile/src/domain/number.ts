/** Reads "71,5" and Arabic digits as people type them. */
export function toNumber(text: string): number {
  const latin = text
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[,٫]/, '.')
    .trim();
  return latin === '' ? NaN : Number(latin);
}
