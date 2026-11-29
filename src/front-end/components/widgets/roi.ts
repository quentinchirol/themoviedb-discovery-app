/**
 * Return on investment (ROI) rule shared by the "most profitable" and
 * "least profitable" movie widgets.
 *
 * - Formula: ROI = (revenue - budget) / budget × 100, expressed in percent.
 * - Eligibility: only movies whose budget and revenue are both known and
 *   strictly positive are ranked; a zero or missing amount is unknown.
 *
 * The ROI is computed and the movies are ranked upstream; widgets only
 * display the provided value with this formatter.
 */
const roiFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats a ROI percentage in French with two decimals, keeping its sign.
 * Returns `null` for a missing or non-finite value, which must be displayed
 * as unknown rather than zero. `0` is a valid ROI.
 */
export function formatRoi(roi: number | null | undefined): string | null {
  if (typeof roi !== 'number' || !Number.isFinite(roi)) return null;
  // Normalize -0 so that a break-even ROI is never displayed as "-0,00".
  return roiFormatter.format(roi === 0 ? 0 : roi);
}

/** Unit displayed after a formatted ROI. */
export const ROI_UNIT = '% ROI';
