/**
 * Human-friendly order number: `TS-XXXXXX` (6 digits).
 * Collision is theoretically possible but vanishingly rare; if we ever hit
 * real traffic volumes the call site should retry on a unique-constraint
 * violation. Kept small so customers can read it over the phone.
 */
export function generateOrderNumber(): string {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `TS-${n}`;
}
