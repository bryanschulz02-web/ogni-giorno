import type { Beoordeling, Inhoud, Instellingen, Kaartstand, Sessie } from './types'

export interface Gegevens {
  standen: Kaartstand[]; eigen: Inhoud[]; beoordelingen: Beoordeling[]; sessies: Sessie[]
  voorrang: string[]; missies: string[]; hoogsteLevel: number; instellingen: Instellingen
}
export interface Backup extends Gegevens { app: 'ogni-giorno'; versie: 1; gemaakt: string }

export const maakBackup = (g: Gegevens, nu: number): Backup => ({ app: 'ogni-giorno', versie: 1, gemaakt: new Date(nu).toISOString(), ...g })

export function leesBackup(tekst: string): Backup {
  let b: Partial<Backup>
  try { b = JSON.parse(tekst) } catch { throw new Error('Dit bestand is geen geldige back-up.') }
  if (b?.app !== 'ogni-giorno') throw new Error('Dit bestand komt niet uit deze app.')
  if (b.versie !== 1) throw new Error('Deze back-up komt uit een nieuwere versie. Werk de app eerst bij.')
  const lijsten = ['standen', 'eigen', 'beoordelingen', 'sessies', 'voorrang', 'missies'] as const
  if (lijsten.some(k => !Array.isArray(b[k])) || !b.instellingen || typeof b.hoogsteLevel !== 'number'
    || b.standen!.some(s => !s?.id || !s.fsrs?.due) || b.sessies!.some(s => !s?.id || !s.datum)) throw new Error('Deze back-up is beschadigd.')
  return b as Backup
}

const opId = <T extends { id: string }>(a: T[], b: T[], kies: (x: T, y: T) => T = x => x) => {
  const m = new Map(a.map(x => [x.id, x]))
  for (const y of b) { const x = m.get(y.id); m.set(y.id, x ? kies(x, y) : y) }
  return [...m.values()]
}

/** Voegt twee toestellen samen. Per kaart wint de laatst bijgewerkte stand; er gaat niets verloren. */
export function voegSamen(hier: Gegevens, daar: Gegevens): Gegevens {
  return {
    standen: opId(hier.standen, daar.standen, (x, y) => (y.gewijzigd > x.gewijzigd ? y : x)),
    eigen: opId(hier.eigen, daar.eigen),
    beoordelingen: opId(hier.beoordelingen, daar.beoordelingen).sort((a, b) => a.op - b.op),
    sessies: opId(hier.sessies, daar.sessies).sort((a, b) => a.start - b.start),
    voorrang: [...new Set([...hier.voorrang, ...daar.voorrang])],
    missies: [...new Set([...hier.missies, ...daar.missies])],
    hoogsteLevel: Math.max(hier.hoogsteLevel, daar.hoogsteLevel),
    instellingen: hier.instellingen,
  }
}
