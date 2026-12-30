import { expect, test } from 'vitest'
import { aantalNieuw, beoordeel, isAanDeBeurt, isGekend, kiesNieuw, maakWachtrij, moeilijkste, teHerhalen, zetTerug } from '../src/logica/planning'
import type { Inhoud, Kaartstand } from '../src/logica/types'
import { t } from './hulp'

const nu = t('2026-03-10T09:00:00'), D = 86400000
const k = (id: string, o: Partial<Inhoud> = {}): Inhoud => ({ id, woord: id, betekenis: id, it: id, nl: id, ...o })
const inhoud = Array.from({ length: 40 }, (_, i) => k('n' + i))
const achterstand = (n: number): Kaartstand[] => Array.from({ length: n }, (_, i) => {
  const s = beoordeel(undefined, 'd' + i, 'goed', nu - 20 * D)
  return { ...s, fsrs: { ...s.fsrs, due: new Date(nu - i * D) } }
})
const rij = (o: Partial<Parameters<typeof maakWachtrij>[0]>) => maakWachtrij({ soort: 15, standen: [], inhoud, beoordelingen: [], voorrang: [], nu, ...o })

test('goed schuift dagen op, niet komt snel terug', () => {
  const goed = beoordeel(undefined, 'a', 'goed', nu), niet = beoordeel(undefined, 'a', 'niet', nu)
  expect(isAanDeBeurt(goed, nu)).toBe(false)
  expect(+new Date(goed.fsrs.due)).toBeGreaterThanOrEqual(nu + D)
  expect(+new Date(niet.fsrs.due)).toBeLessThanOrEqual(+new Date(goed.fsrs.due))
  expect(isAanDeBeurt(niet, nu + D)).toBe(true)
})
test('kaart draait om zodra je hem goed kent en telt pas daarna als gekend', () => {
  let s = beoordeel(undefined, 'a', 'goed', nu), n = 0
  while (s.richting === 'it-nl' && n++ < 10) s = beoordeel(s, 'a', 'goed', +new Date(s.fsrs.due))
  expect(s.richting).toBe('nl-it'); expect(n).toBeGreaterThan(0); expect(isGekend(s)).toBe(false)
  while (!isGekend(s) && n++ < 20) s = beoordeel(s, 'a', 'goed', +new Date(s.fsrs.due))
  expect(isGekend(s)).toBe(true)
  expect(isGekend(beoordeel(s, 'a', 'niet', +new Date(s.fsrs.due)))).toBe(false)
})
test('eerst de herhalingen, langst over tijd eerst, dan nieuwe kaarten', () => {
  const r = rij({ standen: achterstand(3) })
  expect(r.slice(0, 3).map(x => x.id)).toEqual(['d2', 'd1', 'd0'])
  expect(r.slice(3).every(x => x.soort !== 'herhaling')).toBe(true)
  expect(new Set(r.slice(3).map(x => x.id)).size).toBe(5)
})
test('bij achterstand geen nieuwe kaarten, en de rest blijft staan voor morgen', () => {
  const standen = achterstand(200)
  expect(rij({ standen }).every(x => x.soort === 'herhaling')).toBe(true)
  const gedaan = standen.map(s => (Number(s.id.slice(1)) >= 180 ? beoordeel(s, s.id, 'goed', nu) : s))
  expect(teHerhalen(gedaan, nu + D).length).toBeGreaterThanOrEqual(180)
})
test('maximum nieuwe kaarten geldt per tijd en per dag', () => {
  expect([15, 20, 30, 3].map(s => aantalNieuw(s as 15, 0, 0))).toEqual([5, 7, 8, 0])
  expect(aantalNieuw(15, 0, 4)).toBe(1); expect(aantalNieuw(15, 0, 9)).toBe(0); expect(aantalNieuw(15, 26, 0)).toBe(0)
})
test('doorgaan: een paar extra nieuwe kaarten, met een dagmaximum en zonder bij achterstand', () => {
  expect(aantalNieuw(5, 0, 5)).toBe(3); expect(aantalNieuw(10, 0, 5)).toBe(2)
  expect(aantalNieuw(5, 0, 11)).toBe(1); expect(aantalNieuw(5, 0, 12)).toBe(0); expect(aantalNieuw(5, 30, 0)).toBe(0)
})
test('doorgaan 5 minuten: nooit leeg, vult aan met kaarten van vandaag buiten het schema', () => {
  const standen = ['a', 'b'].map(id => beoordeel(undefined, id, 'goed', nu))
  const beoordelingen = Array.from({ length: 12 }, (_, i) => ({ id: 'b' + i, kaart: 'x', op: nu, oordeel: 'goed' as const, nieuw: true }))
  expect(rij({ soort: 5, standen, beoordelingen }).map(x => x.soort)).toEqual(['nogmaals', 'nogmaals'])
})
test('nieuwe kaart: eerst kennismaken, later zelf ophalen', () => {
  const r = rij({})
  for (const id of new Set(r.map(x => x.id))) {
    const b = r.filter(x => x.id === id).map(x => x.soort)
    expect(b).toEqual(['kennismaking', 'eerste'])
  }
})
test('eigen fouten en gekozen woorden gaan voor', () => {
  expect(kiesNieuw([...inhoud, k('fout', { bron: 'fout' })], new Set(['n0']), ['n9'], 3).map(x => x.id)).toEqual(['fout', 'n9', 'n1'])
})
test('noodversie: alleen herhalingen, nooit nieuw', () => {
  expect(rij({ soort: 3, standen: achterstand(4) }).map(x => x.soort)).toEqual(Array(4).fill('herhaling'))
  expect(rij({ soort: 3 })).toEqual([])
  const vooruit = beoordeel(undefined, 'z', 'goed', nu - 0.5 * D - 9 * 3600000)
  vooruit.fsrs.due = new Date(nu + 5 * D)
  expect(rij({ soort: 3, standen: [vooruit] })).toHaveLength(1)
})
test('gemiste kaart komt enkele beurten later terug', () => {
  const r = zetTerug(Array.from({ length: 6 }, (_, i) => ({ id: 'r' + i, soort: 'herhaling' as const })), 'x')
  expect(r[4]).toEqual({ id: 'x', soort: 'nogmaals' })
})
test('eindbaas: de moeilijkste kaarten', () => {
  const s = achterstand(12)
  s[7].fsrs.lapses = 5
  const m = moeilijkste(s, 10)
  expect(m).toHaveLength(10); expect(m[0].id).toBe('d7')
})
