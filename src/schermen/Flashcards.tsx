import { useEffect, useRef, useState } from 'react'
import { huidig, verwerk, vindKaart, alleInhoud, wijzigActief } from '../opslag'
import { maakWachtrij, zetTerug, type Beurt } from '../logica/planning'
import type { Inhoud, Oordeel, Richting, SessieSoort } from '../logica/types'
import { kaal } from '../inhoud'
import { zeg } from '../spraak'
import { Audio } from './deel'

const Woord = ({ k, taal }: { k: Inhoud; taal: 'it' | 'nl' }) => {
  const t = taal === 'it' ? kaal(k.woord) : k.betekenis
  return t ? <p className="woord" lang={taal}>{t}</p> : null
}

/** Eén kaart: zelf ophalen, omdraaien, eerlijk beoordelen. */
export function Kaart({ k, richting, label, opOordeel }: { k: Inhoud; richting: Richting; label?: string; opOordeel: (o: Oordeel) => void }) {
  const [om, zetOm] = useState(false)
  const gedaan = useRef(false)
  const it = richting === 'it-nl'
  const draai = () => { zetOm(true); if (!it) zeg(k.it) }
  const kies = (o: Oordeel) => { if (!gedaan.current) { gedaan.current = true; opOordeel(o) } }
  useEffect(() => { if (it) zeg(k.it) }, [k.it, it])
  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      if (e.repeat || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'r') zeg(k.it)
      else if (!om && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); draai() }
      else if (om && '123'.includes(e.key)) kies((['niet', 'moeilijk', 'goed'] as const)[+e.key - 1])
    }
    window.addEventListener('keydown', t)
    return () => window.removeEventListener('keydown', t)
  })
  return <>
    <div className="inhoud">
      <article className={'kaart midden flash' + (om ? ' om' : '')} onClick={() => !om && draai()}>
        {label && <p className="label">{label}</p>}
        <p className="groot" lang={it ? 'it' : 'nl'}>{it ? k.it : k.nl}</p>
        <Woord k={k} taal={it ? 'it' : 'nl'} />
        {om && <div className="antwoord"><p className="groot tweede" lang={it ? 'nl' : 'it'}>{it ? k.nl : k.it}</p><Woord k={k} taal={it ? 'nl' : 'it'} /></div>}
      </article>
      {(it || om) && <Audio tekst={k.it} />}
      <p className="uitleg midden">{om ? 'Zeg de zin hardop na. Wist je het?' : it ? 'Wat betekent dit?' : 'Zeg het hardop in het Italiaans.'}</p>
    </div>
    <div className="onder">{om
      ? <div className="oordeel"><button className="knop" onClick={() => kies('niet')}>Niet</button><button className="knop" onClick={() => kies('moeilijk')}>Moeilijk</button><button className="knop hoofd" onClick={() => kies('goed')}>Goed</button></div>
      : <button className="knop hoofd" onClick={draai}>Toon antwoord</button>}</div>
  </>
}

function Kennismaking({ k, verder }: { k: Inhoud; verder: () => void }) {
  useEffect(() => { zeg(k.it) }, [k.it])
  useEffect(() => {
    const t = (e: KeyboardEvent) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); verder() } else if (e.key === 'r') zeg(k.it) }
    window.addEventListener('keydown', t)
    return () => window.removeEventListener('keydown', t)
  })
  return <>
    <div className="inhoud">
      <article className="kaart midden flash om"><p className="label">{k.bron === 'fout' ? 'Uit je fouten' : 'Nieuw'}</p>
        <p className="groot" lang="it">{k.it}</p><Woord k={k} taal="it" />
        <div className="antwoord"><p className="groot tweede">{k.nl}</p><Woord k={k} taal="nl" /></div></article>
      <Audio tekst={k.it} />
      <p className="uitleg midden">Luister en zeg de zin hardop na. Je krijgt hem zo terug.</p>
    </div>
    <div className="onder"><button className="knop hoofd" onClick={verder}>Nagezegd</button></div>
  </>
}

export function Flashcards({ soort, klaar }: { soort: SessieSoort; klaar: () => void }) {
  const [rij, zetRij] = useState<Beurt[]>(() => {
    const s = huidig()
    return maakWachtrij({ soort, standen: s.standen.filter(x => vindKaart(x.id)), inhoud: alleInhoud(s), beoordelingen: s.beoordelingen, voorrang: s.voorrang, nu: Date.now() })
  })
  const [n, zetN] = useState(0)
  const leeg = rij.length === 0
  useEffect(() => { if (leeg) klaar() }, [leeg, klaar])
  if (leeg) return null
  const [b, ...rest] = rij
  const k = vindKaart(b.id)!
  const tel = () => wijzigActief(a => ({ ...a, geoefend: (a.geoefend ?? 0) + 1 }))
  const door = (r: Beurt[]) => { zetRij(r); zetN(n + 1) }
  if (b.soort === 'kennismaking') return <Kennismaking key={n} k={k} verder={() => { tel(); door(rest) }} />
  const richting = huidig().standen.find(s => s.id === b.id)?.richting ?? 'it-nl'
  return <Kaart key={n} k={k} richting={richting} label={b.soort === 'nogmaals' ? 'Nog een keer' : undefined} opOordeel={o => {
    if (b.soort !== 'nogmaals') verwerk(b.id, o)
    else tel()
    door(o === 'niet' ? zetTerug(rest, b.id) : rest)
  }} />
}
