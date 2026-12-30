import { expect, test } from 'vitest'
import { grammaticaPunt, isUitspraakfase, kiesHoofdblok, minstGedaan, toetsNodig } from '../src/logica/hoofdblok'
import type { Sessie } from '../src/logica/types'
import { sessie, t } from './hulp'

// 2026-03-02 is een maandag, 2026-03-08 en 2026-03-15 zijn zondagen.
const kies = (sessies: Sessie[], d: string, o = {}) => kiesHoofdblok({ soort: 15, sessies, nu: t(d + 'T10:00:00'), toetsdag: 0, online: true, ...o })
const L = (d: string) => sessie(d, { luisteren: true }), P = (d: string) => sessie(d, { praten: 1 })

test('kiest wat het langst niet is gedaan, los van de weekdag', () => {
  expect(kies([], '2026-03-02')).toBe('luisteren')
  expect(kies([L('2026-03-02')], '2026-03-03')).toBe('praten')
  expect(kies([L('2026-03-02'), P('2026-03-03')], '2026-03-06')).toBe('luisteren')
  expect(kies([P('2026-03-02'), P('2026-03-03')], '2026-03-04')).toBe('luisteren')
})
test('30 minuten doet allebei, noodversie niets, offline luisteren', () => {
  expect(kies([], '2026-03-02', { soort: 30 })).toBe('beide')
  expect(kies([], '2026-03-02', { soort: 3 })).toBe(null)
  expect(kies([L('2026-03-02')], '2026-03-03', { online: false })).toBe('luisteren')
})
test('doorgaan: 5 minuten alleen kaarten, 10 minuten het andere onderdeel', () => {
  expect(kies([L('2026-03-02')], '2026-03-02', { soort: 5 })).toBe(null)
  expect(kies([L('2026-03-02')], '2026-03-02', { soort: 10 })).toBe('praten')
})
test('toets op zondag, en gemist dan in de eerstvolgende sessie', () => {
  const s = [L('2026-03-02'), P('2026-03-07')]
  expect(kies(s, '2026-03-07')).not.toBe('grammatica')
  expect(kies(s, '2026-03-08')).toBe('grammatica')
  expect(kies(s, '2026-03-11')).toBe('grammatica')
  const gedaan = [...s, sessie('2026-03-11', { grammatica: true })]
  expect(kies(gedaan, '2026-03-12')).not.toBe('grammatica')
  expect(kies(gedaan, '2026-03-15')).toBe('grammatica')
})
test('noodversie schuift de toets niet weg; eerste toets pas na 5 dagen', () => {
  expect(toetsNodig([L('2026-03-02'), sessie('2026-03-08', { soort: 3, blok: null })], '2026-03-09', 0)).toBe(true)
  expect(toetsNodig([L('2026-03-07')], '2026-03-08', 0)).toBe(false)
  expect(toetsNodig([L('2026-03-07')], '2026-03-15', 0)).toBe(true)
  expect(toetsNodig([L('2026-03-02')], '2026-03-11', 3)).toBe(true)
})
test('uitspraak: 2 weken, en tot alle lessen een keer zijn gedaan', () => {
  const s = [sessie('2026-03-02', { uitspraak: 'a' }), sessie('2026-03-04', { uitspraak: 'b' })]
  expect(isUitspraakfase([], ['a'], '2026-03-02')).toBe(true)
  expect(isUitspraakfase(s, ['a', 'b'], '2026-03-15')).toBe(true)
  expect(isUitspraakfase(s, ['a', 'b'], '2026-03-16')).toBe(false)
  expect(isUitspraakfase(s, ['a', 'b', 'c'], '2026-03-20')).toBe(true)
})
test('één grammaticapunt per 2 weken met andere oefeningen in de tussenweek', () => {
  const na = (n: number) => grammaticaPunt(Array.from({ length: n }, () => sessie('2026-03-08', { grammatica: true })), 8)
  expect([0, 1, 2, 3].map(n => [na(n).punt, na(n).reeks])).toEqual([[0, 0], [0, 1], [1, 0], [1, 1]])
  expect(na(16).punt).toBe(0)
})
test('onderwerp: minst gedaan eerst', () => expect(minstGedaan(['a', 'b', 'c'], ['a', null, 'b'])).toBe('c'))
