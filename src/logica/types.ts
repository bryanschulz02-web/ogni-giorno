import type { Card } from 'ts-fsrs'

export type Tijd = 15 | 20 | 30
/** 3 is de noodversie, 5 en 10 zijn vrijwillig doorgaan na een sessie. */
export type SessieSoort = Tijd | 3 | 5 | 10
export type Blok = 'luisteren' | 'praten' | 'beide' | 'grammatica'
export type Richting = 'it-nl' | 'nl-it'
export type Oordeel = 'niet' | 'moeilijk' | 'goed'

export interface Inhoud {
  id: string
  woord: string
  betekenis: string
  it: string
  nl: string
  soort?: string
  thema?: string
  blok?: number
  twijfel?: string
  bron?: 'fout' | 'tekst'
  aangemaakt?: number
}

/** De leerstand van één kaart. Bestaat pas zodra je de kaart een keer hebt beoordeeld. */
export interface Kaartstand {
  id: string
  richting: Richting
  fsrs: Card
  gestart: number
  gewijzigd: number
}

export interface Beoordeling {
  id: string
  kaart: string
  op: number
  oordeel: Oordeel
  nieuw: boolean
}

export interface Sessie {
  id: string
  datum: string
  start: number
  soort: SessieSoort
  seconden: number
  blok: Blok | null
  luisteren: boolean
  uitspraak: string | null
  praten: number
  grammatica: boolean
  onderwerpLuisteren: string | null
  onderwerpPraten: string | null
  herhaald: number
  goed: number
  nieuw: number
  stappen: number
  xp: number
  eindbaas: number | null
  foutenLater: boolean
  ingekort: boolean
}

export interface Instellingen {
  tijd: Tijd
  weekdoel: number
  toetsdag: number
  tempo: number
  stem: string | null
  praatvorm: 'typen' | 'praten'
}

export const STANDAARD: Instellingen = {
  tijd: 15, weekdoel: 120, toetsdag: 0, tempo: 0.9, stem: null, praatvorm: 'typen',
}
