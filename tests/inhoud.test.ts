import { expect, test } from 'vitest'
import { GRAMMATICA, KAARTEN, TEKSTEN, UITSPRAAK, WOORDENBOEK } from '../src/inhoud'

test('kaarten: verplichte velden en unieke id', () => {
  const ids = KAARTEN.map(k => k.id)
  expect(ids.filter((x, i) => ids.indexOf(x) !== i), 'dubbele id').toEqual([])
  for (const k of KAARTEN) for (const v of ['id', 'woord', 'betekenis', 'it', 'nl'] as const) expect(k[v]?.trim(), `${k.id} mist ${v}`).toBeTruthy()
})
test('zelfstandige naamwoorden hebben een passend lidwoord', () => {
  for (const k of KAARTEN.filter(k => k.soort === 'zelfstandig naamwoord')) {
    const m = k.woord.match(/^(il|lo|la|i|gli|le) (.+)|^l'(.+)/)
    expect(m, k.woord).toBeTruthy()
    const n = (m![2] ?? m![3]).toLowerCase()
    const lo = /^(s[^aeiouè]|z|gn|ps|pn|y|x)/.test(n), klinker = /^[aeiouèh]/.test(n)
    if (m![3]) expect(klinker, k.woord).toBe(true)
    if (m![1] === 'il') expect(lo || klinker, k.woord).toBe(false)
    if (m![1] === 'lo') expect(lo, k.woord).toBe(true)
    if (m![1] === 'la') expect(klinker, k.woord).toBe(false)
  }
})
test('teksten: 3 tot 8 zinnen, elk woord aantikbaar', () => {
  const ids = new Set(KAARTEN.map(k => k.id))
  for (const t of TEKSTEN) {
    expect(t.zinnen.length).toBeGreaterThanOrEqual(3); expect(t.zinnen.length).toBeLessThanOrEqual(8)
    for (const [it] of t.zinnen) for (const w of it.match(/\p{L}+'?/gu)!) expect(WOORDENBOEK[w.toLowerCase()], `${t.id}: ${w}`).toBeTruthy()
  }
  for (const [w, u] of Object.entries(WOORDENBOEK)) if (u.kaart) expect(ids.has(u.kaart), w).toBe(true)
})
test('uitspraak en grammatica zijn compleet', () => {
  expect(UITSPRAAK).toHaveLength(6)
  expect(GRAMMATICA.slice(0, 5).map(g => g.id)).toEqual(['essere-avere', 'lidwoorden', 'tegenwoordige-tijd', 'vraagzinnen', 'passato-prossimo'])
  for (const g of GRAMMATICA) for (const r of g.oefeningen) for (const o of r) { expect(o.zin).toContain('___'); expect(o.fout).not.toContain(o.goed) }
})
