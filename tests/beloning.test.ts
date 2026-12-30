import { expect, test } from 'vitest'
import { levelVoor, minutenInWeek, minutenPerWeek, onthoudpercentage, streak, weekdoelDeel, weekmissie, xpVoorSessie } from '../src/logica/beloning'
import { sessie, t } from './hulp'

test('streak telt geoefende dagen, vandaag kan nog', () => {
  expect(streak([], '2026-03-04').lengte).toBe(0)
  expect(streak(['2026-03-02', '2026-03-03'], '2026-03-04').lengte).toBe(2)
  expect(streak(['2026-03-02', '2026-03-03', '2026-03-04', '2026-03-04'], '2026-03-04').lengte).toBe(3)
})
test('één gemiste dag per week wordt opgevangen, een tweede niet', () => {
  expect(streak(['2026-03-02', '2026-03-04'], '2026-03-04')).toEqual({ lengte: 2, opgevangen: ['2026-03-03'] })
  expect(streak(['2026-03-02', '2026-03-04', '2026-03-06'], '2026-03-06').lengte).toBe(1)
  expect(streak(['2026-03-02'], '2026-03-05').lengte).toBe(0)
})
test('nieuwe week, nieuwe opvang: zondag en maandag gemist mag', () => {
  expect(streak(['2026-03-07', '2026-03-10'], '2026-03-10').lengte).toBe(2)
})
test('streak klopt over de zomertijd', () => expect(streak(['2026-03-28', '2026-03-29', '2026-03-30'], '2026-03-30').lengte).toBe(3))
test('weekdoel: een lange dag compenseert een korte', () => {
  const s = [sessie('2026-03-02', { seconden: 1800 }), sessie('2026-03-03', { soort: 3, seconden: 180 }), sessie('2026-03-01', { seconden: 900 })]
  expect(minutenInWeek(s, '2026-03-08')).toBe(33)
  expect(weekdoelDeel(33, 120)).toBeCloseTo(0.275); expect(weekdoelDeel(500, 120)).toBe(1)
  expect(minutenPerWeek(s, '2026-03-04', 2)).toEqual([{ week: '2026-02-23', minuten: 15 }, { week: '2026-03-02', minuten: 33 }])
})
test('XP voor onthouden en stappen, niet voor tijd', () => {
  expect(xpVoorSessie({ oordelen: ['goed', 'goed', 'moeilijk', 'niet'], stappen: 3, eindbaas: null })).toBe(73)
  expect(xpVoorSessie({ oordelen: [], stappen: 0, eindbaas: 7 })).toBe(30)
  expect(xpVoorSessie({ oordelen: [], stappen: 0, eindbaas: 6 })).toBe(0)
})
test('levels op echte mijlpalen', () => expect([0, 49, 50, 150, 300, 600, 1000].map(levelVoor)).toEqual([0, 0, 1, 2, 3, 4, 5]))
test('weekmissie wisselt per week en telt alleen deze week', () => {
  const s = [sessie('2026-03-02', { praten: 1 }), sessie('2026-03-09', { praten: 2 }), sessie('2026-03-10', { praten: 1 })]
  expect(weekmissie(s.slice(0, 1), [], '2026-03-03').id).toBe('dagen')
  expect(weekmissie(s, [], '2026-03-10')).toMatchObject({ id: 'gesprekken', stand: 3, klaar: true })
})
test('onthoudpercentage zonder eerste kennismakingen', () => {
  const nu = t('2026-03-10T09:00:00'), b = (oordeel: 'goed' | 'niet', nieuw = false, op = nu) => ({ id: Math.random() + '', kaart: 'a', op, oordeel, nieuw })
  expect(onthoudpercentage([], nu)).toBe(null)
  expect(onthoudpercentage([b('goed'), b('goed'), b('goed'), b('niet'), b('niet', true), b('niet', false, 0)], nu)).toBe(75)
})
