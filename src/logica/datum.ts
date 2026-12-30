/** Alle datums zijn lokale kalenderdagen, als jjjj-mm-dd. */
export function dag(t: number | Date): string {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function vanDag(s: string): Date {
  const [j, m, d] = s.split('-').map(Number)
  return new Date(j, m - 1, d, 12)
}
export function plusDagen(s: string, n: number): string {
  const d = vanDag(s)
  d.setDate(d.getDate() + n)
  return dag(d)
}
export const verschil = (van: string, tot: string) =>
  Math.round((vanDag(tot).getTime() - vanDag(van).getTime()) / 86400000)
/** Maandag van de week waarin deze dag valt. */
export const maandag = (s: string) => plusDagen(s, -((vanDag(s).getDay() + 6) % 7))
export function eindeVanDag(t: number): number {
  const d = new Date(t)
  d.setHours(23, 59, 59, 999)
  return d.getTime()
}
