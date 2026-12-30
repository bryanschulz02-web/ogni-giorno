import { openDB, type IDBPDatabase } from 'idb'
import { useSyncExternalStore } from 'react'
import { KAARTEN, TEKSTEN, UITSPRAAK } from './inhoud'
import { isGekend, beoordeel } from './logica/planning'
import { levelVoor, streak, weekmissie, XP } from './logica/beloning'
import { dag, maandag } from './logica/datum'
import { maakBackup, leesBackup, voegSamen, type Gegevens } from './logica/backup'
import { begin, isLeeg, naarSessie, type Actief } from './logica/sessie'
import { isUitspraakfase, kiesHoofdblok, maxZinnen, minstGedaan } from './logica/hoofdblok'
import { leesFouten } from './logica/prompt'
import { VERDELING } from './logica/tijd'
import { STANDAARD, type Beoordeling, type Inhoud, type Instellingen, type Kaartstand, type Oordeel, type Sessie, type SessieSoort } from './logica/types'

const LIJSTEN = ['standen', 'eigen', 'beoordelingen', 'sessies'] as const
export interface Staat extends Gegevens { geladen: boolean; fout: string | null; actief: Actief | null; foutenOpen: boolean }

let db: IDBPDatabase | null = null
let staat: Staat = {
  geladen: false, fout: null, actief: null, foutenOpen: false, standen: [], eigen: [], beoordelingen: [], sessies: [],
  voorrang: [], missies: [], hoogsteLevel: 0, instellingen: STANDAARD,
}
const luisteraars = new Set<() => void>()
const zet = (d: Partial<Staat>) => { staat = { ...staat, ...d }; luisteraars.forEach(l => l()) }
export const huidig = () => staat
export const useStaat = () => useSyncExternalStore(l => { luisteraars.add(l); return () => luisteraars.delete(l) }, () => staat)

const mislukt = (e: unknown) => { console.error(e); zet({ fout: 'Opslaan lukt niet op dit toestel. Maak ruimte vrij of verlaat de privémodus.' }) }
const bewaar = (store: string, waarde: unknown, sleutel?: string) => { db?.put(store, waarde, sleutel).catch(mislukt) }

export async function laad(): Promise<void> {
  try {
    db = await openDB('ogni-giorno', 1, {
      upgrade(d) { LIJSTEN.forEach(l => d.createObjectStore(l, { keyPath: 'id' })); d.createObjectStore('meta') },
    })
    const [standen, eigen, beoordelingen, sessies] = await Promise.all(LIJSTEN.map(l => db!.getAll(l)))
    const m = async <T,>(k: string, std: T): Promise<T> => (await db!.get('meta', k)) ?? std
    zet({
      standen, eigen, beoordelingen: beoordelingen.sort((a, b) => a.op - b.op), sessies: sessies.sort((a, b) => a.start - b.start),
      voorrang: await m('voorrang', []), missies: await m('missies', []), hoogsteLevel: await m('hoogsteLevel', 0),
      instellingen: { ...STANDAARD, ...(await m('instellingen', {})) }, actief: await m('actief', null), foutenOpen: await m('foutenOpen', false),
      geladen: true,
    })
    navigator.storage?.persist?.().catch(() => {})
  } catch (e) { mislukt(e); zet({ geladen: true }) }
}

// ---------- afgeleid ----------
export const alleInhoud = (s: Staat): Inhoud[] => [...s.eigen, ...KAARTEN]
let kaartIndex: { eigen: Inhoud[]; m: Map<string, Inhoud> } | null = null
export function vindKaart(id: string): Inhoud | undefined {
  if (kaartIndex?.eigen !== staat.eigen) kaartIndex = { eigen: staat.eigen, m: new Map(alleInhoud(staat).map(k => [k.id, k])) }
  return kaartIndex.m.get(id)
}
export const gekend = (s: Staat) => s.standen.filter(isGekend).length
export const totaalXp = (s: Staat) => s.sessies.reduce((t, x) => t + x.xp, 0) + s.missies.length * XP.missie
export const huidigeStreak = (s: Staat, nu = Date.now()) => streak(s.sessies.map(x => x.datum), dag(nu))

// ---------- wijzigen ----------
export function stelIn(d: Partial<Instellingen>) {
  const instellingen = { ...staat.instellingen, ...d }
  zet({ instellingen }); bewaar('meta', instellingen, 'instellingen')
}
export function zetActief(a: Actief | null) { zet({ actief: a }); bewaar('meta', a, 'actief') }
export function wijzigActief(f: (a: Actief) => Actief) {
  if (!staat.actief) return
  const n = f(staat.actief)
  if (n !== staat.actief) zetActief(n)
}

/** Slaat een beoordeling direct op. In de toets telt een kaart die je vandaag al deed niet dubbel voor het schema. */
export function verwerk(id: string, oordeel: Oordeel, toets = false) {
  const nu = Date.now()
  const oud = staat.standen.find(s => s.id === id)
  const nieuw = !oud
  if (!(toets && oud && dag(oud.gewijzigd) === dag(nu) && oordeel !== 'niet')) {
    const stand: Kaartstand = beoordeel(oud, id, oordeel, nu)
    const b: Beoordeling = { id: crypto.randomUUID(), kaart: id, op: nu, oordeel, nieuw }
    zet({ standen: oud ? staat.standen.map(s => (s.id === id ? stand : s)) : [...staat.standen, stand], beoordelingen: [...staat.beoordelingen, b] })
    bewaar('standen', stand); bewaar('beoordelingen', b)
  }
  wijzigActief(a => ({ ...a, oordelen: [...a.oordelen, oordeel], nieuw: a.nieuw + (nieuw ? 1 : 0) }))
}

export function voegEigenToe(k: { it: string; nl: string; woord?: string; betekenis?: string; bron: 'fout' | 'tekst' }) {
  if (staat.eigen.some(e => e.it.toLowerCase() === k.it.toLowerCase() && (!k.woord || e.woord === k.woord))) return
  const kaart: Inhoud = { id: 'eigen-' + crypto.randomUUID(), woord: k.woord ?? '', betekenis: k.betekenis ?? '', it: k.it, nl: k.nl, bron: k.bron, aangemaakt: Date.now() }
  zet({ eigen: [...staat.eigen, kaart] }); bewaar('eigen', kaart)
}
export function verwijderEigen(id: string) {
  zet({ eigen: staat.eigen.filter(e => e.id !== id), standen: staat.standen.filter(s => s.id !== id) })
  db?.delete('eigen', id).catch(mislukt); db?.delete('standen', id).catch(mislukt)
}
export function geefVoorrang(id: string) {
  if (staat.voorrang.includes(id)) return
  const voorrang = [...staat.voorrang, id]
  zet({ voorrang }); bewaar('meta', voorrang, 'voorrang')
}
export function bewaarFouten(tekst: string, max: number): number {
  const f = leesFouten(tekst, max)
  f.forEach(x => voegEigenToe({ ...x, bron: 'fout' }))
  return f.length
}
export function zetFoutenOpen(open: boolean) { zet({ foutenOpen: open }); bewaar('meta', open, 'foutenOpen') }

export function startSessie(soort: SessieSoort) {
  const nu = Date.now(), s = staat, vandaag = dag(nu)
  if (soort === 15 || soort === 20 || soort === 30) stelIn({ tijd: soort })
  const blok = kiesHoofdblok({ soort, sessies: s.sessies, nu, toetsdag: s.instellingen.toetsdag, online: navigator.onLine })
  const luistert = blok === 'luisteren' || blok === 'beide'
  const uitspraak = luistert && isUitspraakfase(s.sessies, UITSPRAAK.map(u => u.id), vandaag)
    ? minstGedaan(UITSPRAAK.map(u => u.id), s.sessies.map(x => x.uitspraak)) : null
  const passend = TEKSTEN.filter(t => t.zinnen.length <= maxZinnen(soort)).map(t => t.id)
  const onderwerpLuisteren = luistert && !uitspraak ? minstGedaan(passend, s.sessies.map(x => x.onderwerpLuisteren)) : null
  const onderwerpPraten = blok === 'beide' && onderwerpLuisteren ? onderwerpLuisteren
    : blok === 'praten' || blok === 'beide' ? minstGedaan(TEKSTEN.map(t => t.id), s.sessies.map(x => x.onderwerpPraten)) : null
  zetActief(begin({ id: crypto.randomUUID(), nu, soort, blok, uitspraak, onderwerpLuisteren, onderwerpPraten }))
}

export interface Uitslag { sessie: Sessie; tijdOm: boolean; levelOmhoog: boolean; missieKlaar: boolean; fouten: number }

/** Bewaart de sessie en ruimt op. Geeft null als er niets is gedaan. */
export function rondAf(): Uitslag | null {
  let a = staat.actief
  if (!a) return null
  if (a.concept.trim()) {
    const n = bewaarFouten(a.concept, VERDELING[a.soort].maxFouten - a.foutenBewaard)
    a = { ...a, concept: '', foutenBewaard: a.foutenBewaard + n }
  }
  if (isLeeg(a)) { zetActief(null); return null }
  const sessie = naarSessie(a)
  const sessies = [...staat.sessies.filter(x => x.id !== sessie.id), sessie]
  const vandaag = sessie.datum, week = maandag(vandaag)
  const missieKlaar = weekmissie(sessies, staat.beoordelingen, vandaag).klaar && !staat.missies.includes(week)
  const missies = missieKlaar ? [...staat.missies, week] : staat.missies
  const level = levelVoor(gekend(staat)), levelOmhoog = level > staat.hoogsteLevel
  const hoogsteLevel = Math.max(level, staat.hoogsteLevel)
  zet({ sessies, missies, hoogsteLevel, actief: null, foutenOpen: sessie.foutenLater || staat.foutenOpen })
  bewaar('sessies', sessie); bewaar('meta', missies, 'missies'); bewaar('meta', hoogsteLevel, 'hoogsteLevel')
  bewaar('meta', null, 'actief'); bewaar('meta', staat.foutenOpen, 'foutenOpen')
  return { sessie, tijdOm: a.tijdOm, levelOmhoog, missieKlaar, fouten: a.foutenBewaard }
}

// ---------- back-up ----------
const gegevens = ({ standen, eigen, beoordelingen, sessies, voorrang, missies, hoogsteLevel, instellingen }: Staat): Gegevens =>
  ({ standen, eigen, beoordelingen, sessies, voorrang, missies, hoogsteLevel, instellingen })
export const exporteer = () => JSON.stringify(maakBackup(gegevens(staat), Date.now()))

export async function importeer(tekst: string, vervang: boolean): Promise<void> {
  const b = leesBackup(tekst)
  const { standen, eigen, beoordelingen, sessies, voorrang, missies, hoogsteLevel, instellingen } = b
  const nieuw: Gegevens = vervang
    ? { standen, eigen, beoordelingen, sessies, voorrang, missies, hoogsteLevel, instellingen: { ...STANDAARD, ...instellingen } }
    : voegSamen(gegevens(staat), b)
  // Eén transactie: het lukt helemaal of er verandert niets.
  const tx = db!.transaction([...LIJSTEN, 'meta'], 'readwrite')
  for (const l of LIJSTEN) { tx.objectStore(l).clear(); for (const x of nieuw[l]) tx.objectStore(l).put(x) }
  for (const k of ['voorrang', 'missies', 'hoogsteLevel', 'instellingen'] as const) tx.objectStore('meta').put(nieuw[k], k)
  await tx.done
  zet(nieuw)
}
