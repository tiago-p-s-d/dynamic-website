/** Converte números em px (ex.: fontSize: 18 → "18px"); strings passam direto ("1.5rem"). */
export function px(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  return typeof value === 'number' ? `${value}px` : String(value);
}

export function str(value: unknown): string | null {
  return value === undefined || value === null || value === '' ? null : String(value);
}
