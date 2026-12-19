/** Check before reading a dropped file, and again at the player boundary for saved bytes. */
export const SCORE_EXTENSIONS = ['.gp', '.gp3', '.gp4', '.gp5', '.gpx'];
export const SCORE_LIMIT_MIB = 20;

export function scoreSizeError(size: number): string | null {
  if (!size) return 'This score is empty. Choose another Guitar Pro file.';
  if (size > SCORE_LIMIT_MIB * 1024 * 1024)
    return `Choose a Guitar Pro file up to ${SCORE_LIMIT_MIB} MiB.`;
  return null;
}

export function scoreFileError(file: Pick<File, 'name' | 'size'>): string | null {
  if (!SCORE_EXTENSIONS.some((suffix) => file.name.toLowerCase().endsWith(suffix)))
    return `Choose a Guitar Pro file (${SCORE_EXTENSIONS.join(', ')}).`;
  return scoreSizeError(file.size);
}
