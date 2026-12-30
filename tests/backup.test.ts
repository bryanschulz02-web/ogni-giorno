import { expect, test } from 'vitest'
import { leesBackup, maakBackup, voegSamen, type Gegevens } from '../src/logica/backup'
import { leesFouten, maakPrompt } from '../src/logica/prompt'
import { beoordeel } from '../src/logica/planning'
import { STANDAARD } from '../src/logica/types'
import { sessie } from './hulp'

const g = (o: Partial<Gegevens> = {}): Gegevens => ({ standen: [], eigen: [], beoordelingen: [], sessies: [], voorrang: [], missies: [], hoogsteLevel: 0, instellingen: STANDAARD, ...o })
test('export en import geven hetzelfde terug', () => {
  const x = g({ standen: [beoordeel(undefined, 'a', 'goed', 1000)], sessies: [sessie('2026-03-02')] })
  const b = leesBackup(JSON.stringify(maakBackup(x, 0)))
  expect(b.sessies).toEqual(x.sessies); expect(b.standen[0].fsrs.stability).toBe(x.standen[0].fsrs.stability)
  expect(isFinite(+new Date(beoordeel(b.standen[0], 'a', 'goed', 9e8).fsrs.due))).toBe(true)
})
test('kapotte of vreemde bestanden worden geweigerd', () => {
  expect(() => leesBackup('hoi')).toThrow(); expect(() => leesBackup('{"app":"anders"}')).toThrow(); expect(() => leesBackup('{"app":"ogni-giorno","versie":1}')).toThrow('beschadigd')
})
test('samenvoegen van telefoon en pc verliest niets', () => {
  const oud = beoordeel(undefined, 'a', 'niet', 1000), nieuw = beoordeel(oud, 'a', 'goed', 9e8), s1 = sessie('2026-03-02'), s2 = sessie('2026-03-03')
  const r = voegSamen(g({ standen: [nieuw], sessies: [s1], hoogsteLevel: 1 }), g({ standen: [oud, { ...oud, id: 'b' }], sessies: [s2, s1] }))
  expect(r.standen).toHaveLength(2); expect(r.standen[0]).toBe(nieuw); expect(r.sessies).toEqual([s1, s2]); expect(r.hoogsteLevel).toBe(1)
})
test('fouten uit Claude lezen, ook met opmaak, tot het maximum', () => {
  const x = '1. **Vorrei un caffè** = Ik wil graag een koffie\n- Ho fame → Ik heb honger\nGoed gedaan!\nSono qui = Ik ben hier\nCiao = Hoi'
  expect(leesFouten(x, 3)).toEqual([{ it: 'Vorrei un caffè', nl: 'Ik wil graag een koffie' }, { it: 'Ho fame', nl: 'Ik heb honger' }, { it: 'Sono qui', nl: 'Ik ben hier' }])
  expect(leesFouten('zomaar tekst', 3)).toEqual([])
})
test('prompt bevat niveau, woorden, tijd en de 3 fouten', () => {
  const p = maakPrompt({ situatie: 'Koffie.', rol: 'barista', woorden: ['il caffè'], minuten: 7, vorm: 'typen', beginner: true, dagen: 1 })
  for (const w of ['A0', 'il caffè', '7 minuten', '3 belangrijkste fouten', 'barista']) expect(p).toContain(w)
})
