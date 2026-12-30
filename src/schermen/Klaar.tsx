import { useMemo } from 'react'
import { huidigeStreak, useStaat, type Uitslag } from '../opslag'
import { minutenInWeek, STEDEN, weekdoelDeel, XP } from '../logica/beloning'
import { aantal } from './deel'

export function Klaar({ u, door, terug, naarReis }: { u: Uitslag; door: (s: 5 | 10) => void; terug: () => void; naarReis: () => void }) {
  const s = useStaat(), x = u.sessie
  const { lengte } = huidigeStreak(s)
  const min = minutenInWeek(s.sessies, x.datum), doel = s.instellingen.weekdoel
  const snippers = useMemo(() => Array.from({ length: 36 }, (_, i) => ({ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.07}s`, background: ['#ffd23f', '#f4efe4', '#5fbf7f', '#e8674f'][i % 4], '--x': `${((i * 53) % 120) - 60}px`, '--r': `${(i * 97) % 720}deg` }) as React.CSSProperties), [])
  const stad = STEDEN[s.hoogsteLevel]
  return <main className="scherm klaar">
    <div className="snippers" aria-hidden="true">{snippers.map((st, i) => <i key={i} style={st} />)}</div>
    <div className="inhoud">
      <h1>{u.tijdOm ? 'De tijd is om. Je bent klaar!' : 'Je bent klaar voor vandaag!'}</h1>
      <p className="reuzen">+{x.xp + (u.missieKlaar ? XP.missie : 0)}<small>XP</small></p>
      {u.levelOmhoog && <button className="kaart feest" onClick={naarReis}><b>Nieuwe stad: {stad.nl}</b><span>Je kent {stad.woorden} woorden. Bekijk de kaart.</span></button>}
      {u.missieKlaar && <p className="kaart feest"><b>Weekmissie gehaald</b><span>{XP.missie} XP extra</span></p>}
      <dl className="cijfers">
        <div><dt>herhaald</dt><dd>{x.herhaald - x.nieuw}</dd></div><div><dt>nieuw</dt><dd>{x.nieuw}</dd></div>
        <div><dt>goed</dt><dd>{x.herhaald ? Math.round((100 * x.goed) / x.herhaald) + '%' : '–'}</dd></div><div><dt>{lengte === 1 ? 'dag op rij' : 'dagen op rij'}</dt><dd>{lengte}</dd></div>
      </dl>
      <section className="kaart weekdoel"><div className="rij"><h2>Weekdoel</h2><p><b>{min}</b> van {doel} minuten</p></div><div className="balk"><i style={{ width: `${100 * weekdoelDeel(min, doel)}%` }} /></div></section>
      {x.eindbaas !== null && <p className="uitleg midden">Eindbaas: {aantal(x.eindbaas, 'treffer', 'treffers')}</p>}
      {u.fouten > 0 && <p className="uitleg midden">{aantal(u.fouten, 'fout is nu een flashcard', 'fouten zijn nu flashcards')}.</p>}
      {x.foutenLater && <p className="uitleg midden">Je fouten uit het gesprek kun je aan het begin van de volgende sessie invoeren.</p>}
      <section className="doorgaan"><h2>Nog zin om door te gaan?</h2>
        <div className="knoppen"><button className="knop" onClick={() => door(5)}>Nog 5 min</button><button className="knop" onClick={() => door(10)}>Nog 10 min</button></div></section>
    </div>
    <div className="onder"><button className="knop hoofd" onClick={terug}>Klaar</button></div>
  </main>
}
