import { useEffect, useMemo, useState } from 'react'
import { huidig, geefVoorrang, vindKaart, voegEigenToe, useStaat } from '../opslag'
import { kaal, schud, TEKSTEN, UITSPRAAK, WOORDENBOEK, type Tekst } from '../inhoud'
import { maxZinnen, minstGedaan } from '../logica/hoofdblok'
import type { SessieSoort } from '../logica/types'
import { useStem, zeg } from '../spraak'
import { Audio, Naspreken, Zinnen } from './deel'

/** Meerkeuze met direct antwoord. */
export function Keuze({ opties, goed, opKeuze, lang }: { opties: string[]; goed: string; opKeuze: (juist: boolean) => void; lang?: string }) {
  const [k, zetK] = useState<string | null>(null)
  return <div className="keuzes" aria-live="polite">{opties.map(o => <button key={o} lang={lang} disabled={k !== null}
    className={'knop ' + (k === null ? '' : o === goed ? 'juist' : o === k ? 'mis' : 'dof')} onClick={() => { zetK(o); opKeuze(o === goed) }}>
    {o}{k !== null && o === goed ? ' ✓' : k === o ? ' ✗' : ''}</button>)}</div>
}

function Leestekst({ t }: { t: Tekst }) {
  const s = useStaat()
  const [open, zetOpen] = useState<number[]>([])
  const [w, zetW] = useState<{ vorm: string; zin: number } | null>(null)
  const u = w && WOORDENBOEK[w.vorm.toLowerCase()]
  const kaart = u?.kaart ? vindKaart(u.kaart) : undefined
  const titel = kaart ? kaal(kaart.woord) : u?.nieuw?.[0]
  const heeft = kaart ? s.voorrang.includes(kaart.id) || s.standen.some(x => x.id === kaart.id) : !!titel && s.eigen.some(e => e.woord === titel)
  const bewaar = () => {
    if (kaart) geefVoorrang(kaart.id)
    else if (u?.nieuw && w) voegEigenToe({ it: t.zinnen[w.zin][0], nl: t.zinnen[w.zin][1], woord: u.nieuw[0], betekenis: u.nieuw[1], bron: 'tekst' })
  }
  return <>
    <ol className="tekst">{t.zinnen.map(([it, nl], i) => <li key={i}>
      <p lang="it">{it.split(/(\p{L}+'?)/u).map((d, j) => /\p{L}/u.test(d)
        ? <button key={j} className={'tikwoord' + (w?.zin === i && w.vorm === d ? ' aan' : '')} onClick={() => { zetW({ vorm: d, zin: i }); zeg(d) }}>{d}</button> : <span key={j}>{d}</span>)}</p>
      {open.includes(i) ? <p className="vertaling">{nl}</p> : <button className="vertaalknop" onClick={() => zetOpen([...open, i])}>Vertaling</button>}
    </li>)}</ol>
    {w && u && <aside className="woordblad" aria-live="polite">
      <div><b lang="it">{w.vorm.toLowerCase()}</b><p>{u.betekenis}</p>{titel && titel.toLowerCase() !== w.vorm.toLowerCase() && <p className="stil">Kaart: <span lang="it">{titel}</span></p>}</div>
      {titel && <button className="knop licht" disabled={heeft} onClick={bewaar}>{heeft ? 'Bewaard ✓' : 'Bewaar als kaart'}</button>}
      <button className="sluit" aria-label="Sluit" onClick={() => zetW(null)}>×</button>
    </aside>}
  </>
}

export function Luisteren({ eerste, over, soort, klaar }: { eerste: string; over: number; soort: SessieSoort; klaar: () => void }) {
  const [gehad, zetGehad] = useState([eerste])
  const [stap, zetStap] = useState<'luister' | 'lees' | 'zeg' | 'meer'>('luister')
  const [antwoord, zetAntwoord] = useState(false)
  const [zin, zetZin] = useState(-1)
  const { status } = useStem()
  const id = gehad[gehad.length - 1]
  const t = TEKSTEN.find(x => x.id === id)!
  const opties = useMemo(() => schud([t.vraag.goed, ...t.vraag.fout]), [t])
  const hele = t.zinnen.map(z => z[0])

  if (stap === 'zeg') return <Naspreken zinnen={t.zinnen} klaar={() => (over > 150000 ? zetStap('meer') : klaar())} />
  if (stap === 'meer') {
    const rest = TEKSTEN.filter(x => x.zinnen.length <= maxZinnen(soort) && !gehad.includes(x.id)).map(x => x.id)
    const volgende = minstGedaan(rest, huidig().sessies.map(x => x.onderwerpLuisteren))
    return <><div className="inhoud"><h2>Er is nog tijd</h2><p className="uitleg">Volgende tekst: {TEKSTEN.find(x => x.id === volgende)!.titel.toLowerCase()}.</p></div>
      <div className="onder"><button className="knop" onClick={klaar}>Ga verder</button><button className="knop hoofd" onClick={() => { zetGehad([...gehad, volgende]); zetAntwoord(false); zetStap('luister') }}>Nog een tekst</button></div></>
  }
  return <>
    <div className="inhoud">
      <h2>{t.titel}</h2>
      {stap === 'luister' ? <>
        <p className="uitleg">{status === 'gevonden' ? 'Luister eerst zonder tekst. Je hoeft niet alles te begrijpen.' : 'Zonder Italiaanse stem kun je de tekst alleen lezen.'}</p>
        <div className="kaart midden golf" aria-hidden="true">{hele.map((_, i) => <i key={i} className={i === zin ? 'aan' : ''} />)}</div>
        <Audio tekst={hele} label="Speel af" opZin={zetZin} />
        <h3>{t.vraag.vraag}</h3>
        <Keuze key={id} opties={opties} goed={t.vraag.goed} opKeuze={() => zetAntwoord(true)} />
      </> : <>
        <p className="uitleg">Tik op een woord voor de betekenis.</p>
        <Audio tekst={hele} label="Speel af" />
        <Leestekst t={t} />
      </>}
    </div>
    <div className="onder"><button className="knop hoofd" onClick={() => { zetZin(-1); zetStap(stap === 'luister' ? 'lees' : 'zeg') }}>{stap === 'lees' ? 'Nazeggen' : antwoord ? 'Lees de tekst' : 'Toon de tekst'}</button></div>
  </>
}

export function Uitspraak({ les, klaar }: { les: string; klaar: () => void }) {
  const u = UITSPRAAK.find(x => x.id === les)!
  const [stap, zetStap] = useState<'uitleg' | 'oor' | 'zeg'>('uitleg')
  const [i, zetI] = useState(0)
  const [juist, zetJuist] = useState<boolean | null>(null)
  const [score, zetScore] = useState(0)
  const { status } = useStem()
  const vragen = useMemo(() => schud([...u.paren, ...u.paren]).slice(0, 8).map(p => ({ p, doel: p[Math.random() < 0.5 ? 0 : 1] })), [u])
  const v = vragen[i]
  useEffect(() => { if (stap === 'oor') zeg(v.doel) }, [stap, v])

  if (stap === 'zeg') return <Naspreken zinnen={[...u.woorden.slice(0, 5), ...u.zinnen]} klaar={klaar} />
  if (stap === 'oor') return <>
    <div className="inhoud"><h2>Wat hoor je?</h2><p className="uitleg">{i + 1} van {vragen.length}, {score} goed</p>
      <Audio tekst={v.doel} />
      <Keuze key={i} lang="it" opties={v.p} goed={v.doel} opKeuze={g => { zetJuist(g); if (g) zetScore(score + 1) }} />
      {juist !== null && <p className="uitleg">{juist ? 'Goed gehoord.' : 'Luister naar het verschil:'} {v.p.map(w => <button key={w} className="tikwoord aan" lang="it" onClick={() => zeg(w)}>{w}</button>)}</p>}
    </div>
    <div className="onder"><button className="knop hoofd" disabled={juist === null} onClick={() => { zetJuist(null); if (i + 1 < vragen.length) zetI(i + 1); else zetStap('zeg') }}>Volgende</button></div>
  </>
  return <>
    <div className="inhoud"><p className="label">Uitspraak</p><h2>{u.titel}</h2>{u.uitleg.map(x => <p key={x}>{x}</p>)}<h3>Luister en zeg na</h3><Zinnen zinnen={u.woorden} /></div>
    <div className="onder"><button className="knop hoofd" onClick={() => zetStap(status === 'gevonden' ? 'oor' : 'zeg')}>Verder</button></div>
  </>
}
