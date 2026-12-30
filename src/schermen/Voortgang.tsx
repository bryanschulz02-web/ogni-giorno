import { useState } from 'react'
import { gekend, huidigeStreak, useStaat, vindKaart } from '../opslag'
import { minutenPerWeek, onthoudpercentage } from '../logica/beloning'
import { dag, maandag, plusDagen, vanDag } from '../logica/datum'
import { KEN_DAGEN, moeilijkste } from '../logica/planning'
import { kaal } from '../inhoud'
import { Speel, cijfer } from './deel'

const kort = (d: string) => vanDag(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })

export function Voortgang() {
  const s = useStaat(), nu = Date.now(), vandaag = dag(nu)
  const weken = minutenPerWeek(s.sessies, vandaag, 8), doel = s.instellingen.weekdoel
  const top = Math.max(doel * 1.15, ...weken.map(w => w.minuten), 1)
  const [kies, zetKies] = useState(7)
  const [maand, zetMaand] = useState(() => vandaag.slice(0, 7))
  const pct = onthoudpercentage(s.beoordelingen, nu)
  const { opgevangen } = huidigeStreak(s)
  const perDag = new Map<string, number>()
  s.sessies.forEach(x => perDag.set(x.datum, (perDag.get(x.datum) ?? 0) + Math.max(1, Math.round(x.seconden / 60))))
  const eerste = maand + '-01', begin = maandag(eerste)
  const dagen = Array.from({ length: 42 }, (_, i) => plusDagen(begin, i)).filter((d, i) => i < 35 || d.slice(0, 7) === maand)
  const schuif = (n: number) => { const d = vanDag(eerste); d.setMonth(d.getMonth() + n); zetMaand(dag(d).slice(0, 7)) }
  const lastig = moeilijkste(s.standen.filter(x => x.fsrs.lapses > 0 || s.beoordelingen.some(b => b.kaart === x.id && b.oordeel === 'niet')).filter(x => vindKaart(x.id)), 8)
  const gestart = s.standen.length

  return <main className="scherm">
    <h1>Voortgang</h1>
    <div className="tegels">
      <section className="kaart"><p className="reuzen">{cijfer(gekend(s))}</p><h2>woorden die je echt kent</h2><p className="stil">Je haalt ze zelf op in het Italiaans en onthoudt ze minstens {KEN_DAGEN} dagen. Je bent nu met {cijfer(gestart)} kaarten bezig.</p></section>
      <section className="kaart"><p className="reuzen">{pct === null ? '–' : pct + '%'}</p><h2>onthouden</h2><p className="stil">{pct === null ? 'Zichtbaar na je eerste herhalingen.' : 'Van je herhalingen in de laatste 30 dagen. Rond de 90% is precies goed.'}</p></section>
    </div>
    <section className="kaart"><div className="rij"><h2>Minuten per week</h2><p aria-live="polite"><b>{weken[kies].minuten}</b> min, week van {kort(weken[kies].week)}</p></div>
      <div className="grafiek"><span className="doellijn" style={{ bottom: `${(100 * doel) / top}%` }}><em>doel {doel}</em></span>
        {weken.map((w, i) => <button key={w.week} className={i === kies ? 'aan' : ''} onMouseEnter={() => zetKies(i)} onFocus={() => zetKies(i)} onClick={() => zetKies(i)} aria-label={`Week van ${kort(w.week)}: ${w.minuten} minuten`}><i style={{ height: `${(100 * w.minuten) / top}%` }} /></button>)}</div>
      <div className="as"><span>{kort(weken[0].week)}</span><span>deze week</span></div></section>
    <section className="kaart"><div className="rij"><button className="pijl" aria-label="Vorige maand" onClick={() => schuif(-1)}>‹</button><h2>{vanDag(eerste).toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })}</h2><button className="pijl" aria-label="Volgende maand" disabled={maand >= vandaag.slice(0, 7)} onClick={() => schuif(1)}>›</button></div>
      <ol className="kalender">{[...'mdwdvzz'].map((l, i) => <li key={'k' + i} className="kopje" aria-hidden="true">{l}</li>)}
        {dagen.map(d => { const m = perDag.get(d), op = opgevangen.includes(d)
          return <li key={d} className={(d.slice(0, 7) !== maand ? 'buiten ' : '') + (m ? 'aan ' : op ? 'half ' : '') + (d === vandaag ? 'nu' : '')} aria-label={`${kort(d)}${m ? `, ${m} minuten` : op ? ', opgevangen' : ''}`}>{+d.slice(8)}</li> })}</ol>
      <p className="stil"><i className="stip aan" /> geoefend <i className="stip half" /> opgevangen</p></section>
    <section className="kaart"><h2>Lastigste woorden</h2>{lastig.length ? <ul className="zinnen">{lastig.map(x => { const k = vindKaart(x.id)!; return <li key={x.id}><Speel tekst={k.it} /><div><b lang="it">{kaal(k.woord) || k.it}</b><span>{k.betekenis || k.nl}</span></div></li> })}</ul> : <p className="stil">Nog geen. Woorden die je een paar keer mist, verschijnen hier.</p>}</section>
  </main>
}
