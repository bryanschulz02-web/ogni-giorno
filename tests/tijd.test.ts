import { expect, test } from 'vitest'
import { geoefendeSeconden, grenzen, promptMinuten, VERDELING, volgendeFase } from '../src/logica/tijd'
import { begin, kortIn, naarSessie, tik, verder } from '../src/logica/sessie'
import type { Blok, SessieSoort } from '../src/logica/types'

const MIN = 60000
const start = (soort: SessieSoort, blok: Blok | null) => begin({ id: 'x', nu: 0, soort, blok, uitspraak: null, onderwerpLuisteren: 'koffie', onderwerpPraten: 'koffie' })

test.each([3, 5, 10, 15, 20, 30] as const)('de onderdelen van %i minuten zijn samen precies de gekozen tijd', s => {
  const v = VERDELING[s]
  expect(v.flashcards + v.hoofdblok + v.afronden).toBe(s)
  expect(grenzen(0, s).einde).toBe(s * MIN)
})
test('verdeling en maxima zoals afgesproken', () => {
  expect(VERDELING[15]).toEqual({ flashcards: 6, hoofdblok: 8, afronden: 1, maxNieuw: 5, maxFouten: 3 })
  expect(VERDELING[20]).toEqual({ flashcards: 7, hoofdblok: 11, afronden: 2, maxNieuw: 7, maxFouten: 5 })
  expect(VERDELING[30]).toEqual({ flashcards: 9, hoofdblok: 19, afronden: 2, maxNieuw: 8, maxFouten: 5 })
})
test.each([[15, 'praten'], [20, 'luisteren'], [30, 'beide'], [15, 'grammatica'], [3, null], [5, null], [10, 'praten']] as const)(
  'een sessie van %i minuten (%s) loopt zonder enige tik nooit uit', (soort, blok) => {
    let a = start(soort, blok), klaar = -1
    const fasen = new Set<string>()
    for (let nu = 0; nu <= 40 * MIN && klaar < 0; nu += 500) { a = tik(a, nu); fasen.add(a.fase); if (a.fase === 'klaar') klaar = nu }
    expect(klaar).toBe(soort * MIN)
    if (soort !== 3 && soort !== 5) expect([...fasen]).toEqual(['flashcards', 'hoofdblok', 'afronden', 'klaar'])
  })
test('30 minuten: 9 luisteren, dan 10 praten', () => {
  let a = tik(start(30, 'beide'), 9 * MIN)
  expect(a.deel).toBe('luisteren')
  a = tik(a, 18 * MIN - 1000); expect(a.deel).toBe('luisteren')
  a = tik(a, 18 * MIN); expect(a.deel).toBe('praten')
  a = tik(a, 28 * MIN); expect(a.fase).toBe('afronden')
})
test('te laat terug uit de Claude-app: direct klaar, gesprek telt, fouten schuiven door', () => {
  let a = tik(start(15, 'praten'), 6 * MIN)
  a = { ...a, gesprekBezig: true }
  a = tik(a, 25 * MIN)
  expect(a.fase).toBe('klaar'); expect(a.tijdOm).toBe(true)
  const s = naarSessie({ ...a, laatstActief: 25 * MIN })
  expect(s.praten).toBe(1); expect(s.foutenLater).toBe(true); expect(s.seconden).toBe(900)
})
test('tijd die overblijft gaat naar het hoofdblok, het einde blijft staan', () => {
  const a = verder(start(15, 'praten'), 2 * MIN)
  expect(a.fase).toBe('hoofdblok'); expect(a.grenzen.hoofdblok).toBe(14 * MIN)
})
test('inkorten rondt af, bewaart alles en maakt nooit langer', () => {
  const a = kortIn({ ...tik(start(20, 'praten'), 8 * MIN), oordelen: ['goed', 'niet'] }, 10 * MIN)
  expect(a.fase).toBe('afronden'); expect(a.grenzen.einde).toBe(12 * MIN); expect(naarSessie(a).herhaald).toBe(2)
  const laat = kortIn(tik(start(20, 'praten'), 17.9 * MIN), 17.9 * MIN)
  expect(laat.grenzen.einde).toBeLessThanOrEqual(20 * MIN)
})
test('hulpfuncties', () => {
  expect(volgendeFase('afronden', 0, grenzen(0, 15))).toBe('afronden')
  expect(promptMinuten(0, 8 * MIN)).toBe(7); expect(promptMinuten(0, MIN)).toBe(2)
  expect(geoefendeSeconden(0, 99 * MIN, 15 * MIN)).toBe(900)
})
