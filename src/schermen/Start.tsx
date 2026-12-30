import { useState } from 'react'
import { huidigeStreak, useStaat } from '../opslag'
import { dag, maandag, plusDagen } from '../logica/datum'
import { minutenInWeek, weekdoelDeel } from '../logica/beloning'
import { toetsNodig } from '../logica/hoofdblok'
import type { SessieSoort, Tijd } from '../logica/types'
import { Stemmelding } from './deel'

export function Start({ start, hervat, naarInstellen }: { start: (t: SessieSoort) => void; hervat: () => void; naarInstellen: () => void }) {
  const s = useStaat()
  const [tijd, zetTijd] = useState<Tijd>(s.instellingen.tijd)
  const vandaag = dag(Date.now())
  const { lengte, opgevangen } = huidigeStreak(s)
  const minuten = minutenInWeek(s.sessies, vandaag), doel = s.instellingen.weekdoel
  const gedaan = new Set(s.sessies.map(x => x.datum))
  const week = Array.from({ length: 7 }, (_, i) => plusDagen(maandag(vandaag), i))
  const toets = toetsNodig(s.sessies, vandaag, s.instellingen.toetsdag)

  return <main className="scherm start">
    <header className="streak">
      <p className="reuzen">{lengte}</p>
      <div><h1>{lengte === 1 ? 'dag op rij' : 'dagen op rij'}</h1>
        <ol className="weekrij" aria-label="Deze week">{week.map((d, i) => <li key={d} className={(gedaan.has(d) ? 'aan ' : opgevangen.includes(d) ? 'half ' : '') + (d === vandaag ? 'nu' : '')}
          aria-label={`${['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'][i]}${gedaan.has(d) ? ', geoefend' : opgevangen.includes(d) ? ', opgevangen' : ''}`}>{'mdwdvzz'[i]}</li>)}</ol></div>
    </header>

    <section className="kaart weekdoel">
      <div className="rij"><h2>Weekdoel</h2><p><b>{minuten}</b> van {doel} minuten</p></div>
      <div className="balk" role="progressbar" aria-label="Weekdoel" aria-valuenow={minuten} aria-valuemin={0} aria-valuemax={doel}><i style={{ width: `${100 * weekdoelDeel(minuten, doel)}%` }} /></div>
    </section>

    <Stemmelding meer={naarInstellen} />

    <div className="onderkant">
      {s.actief ? <><p className="uitleg midden">Je sessie van {s.actief.soort} minuten loopt nog.</p><button className="knop hoofd reus" onClick={hervat}>Ga verder</button></> : <>
        <div className="tijden" role="radiogroup" aria-label="Hoe lang wil je leren?">
          {([15, 20, 30] as const).map(t => <button key={t} role="radio" aria-checked={tijd === t} className={tijd === t ? 'aan' : ''} onClick={() => zetTijd(t)}><b>{t}</b>min</button>)}
        </div>
        <button className="knop hoofd reus" onClick={() => start(tijd)}>{gedaan.has(vandaag) ? 'Nog een keer' : 'Start'}</button>
        <button className="nood" disabled={!s.standen.length} onClick={() => start(3)}>{s.standen.length ? 'Weinig tijd? 3 minuten herhalen' : '3 minuten herhalen kan na je eerste sessie'}</button>
        {toets && <p className="stil">Vandaag: grammatica en de eindbaas</p>}
      </>}
    </div>
  </main>
}
