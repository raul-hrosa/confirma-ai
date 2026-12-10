/** Brazilian phone while typing: "(11) 91234-5678" (mobile) or "(11) 1234-5678" (landline). */
export function maskPhone(input: string): string {
  let d = input.replace(/\D/g, '');
  // Pasted "+55 11 ..." or "5511...": drop the country code.
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  d = d.slice(0, 11);
  if (d.length === 0) return '';
  const area = d.slice(0, 2);
  const rest = d.slice(2);
  if (rest.length === 0) return `(${area}`;
  const split = d.length <= 10 ? 4 : 5;
  const body = rest.length <= split ? rest : `${rest.slice(0, split)}-${rest.slice(split)}`;
  return `(${area}) ${body}`;
}

/**
 * Money in reais while typing, like a calculator: digits fill from the right ("8000" -> "80,00").
 * No thousands separator, so it stays what parsePriceToCents accepts. Empty when there are no digits.
 */
export function maskMoney(input: string): string {
  const digits = input.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8);
  if (digits === '') return '';
  const padded = digits.padStart(3, '0');
  return `${padded.slice(0, -2)},${padded.slice(-2)}`;
}
