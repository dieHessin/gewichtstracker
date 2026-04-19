/**
 * BMI = weight (kg) / height (m)^2
 */
export function computeBMI(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100
  return Number((weightKg / (heightM * heightM)).toFixed(1))
}
