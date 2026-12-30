import { gekend, totaalXp, useStaat } from '../opslag'
import { STEDEN, weekmissie } from '../logica/beloning'
import { dag } from '../logica/datum'
import italie from '../data/italie.json'
import { cijfer } from './deel'

export function Reis() {
  const s = useStaat()
  const n = gekend(s), level = s.hoogsteLevel, stad = STEDEN[level], volgende = STEDEN[level + 1]
  const m = weekmissie(s.sessies, s.beoordelingen, dag(Date.now()))
  const punt = (naam: string) => (italie.steden as unknown as Record<string, [number, number]>)[naam]
  return <main className="scherm">
    <h1>Je reis</h1>
    <div className="reisraster">
      <figure className="kaart landkaart">
        <svg viewBox={italie.viewBox} role="img" aria-label={`Kaart van Italië. Je bent in ${stad.nl}.`}>
          <path d={italie.pad} className="land" />
          <polyline points={STEDEN.map(x => punt(x.stad).join(',')).join(' ')} className="route" />
          <polyline points={STEDEN.slice(0, level + 1).map(x => punt(x.stad).join(',')).join(' ')} className="route aan" />
          {STEDEN.map((x, i) => { const [cx, cy] = punt(x.stad), vrij = i <= level; const links = x.stad === 'Bologna' || x.stad === 'Firenze'
            return <g key={x.stad} className={vrij ? 'stad vrij' : 'stad'}>{i === level && <circle cx={cx} cy={cy} r="11" className="hier" />}<circle cx={cx} cy={cy} r="5.5" />
              <text x={cx + (links ? -10 : 11)} y={cy + 5} textAnchor={links ? 'end' : 'start'}>{vrij ? x.nl : x.woorden}</text></g> })}
        </svg>
      </figure>
      <div className="stapel">
        <section className="kaart"><p className="label">Level {level + 1}</p><h2 className="stadnaam">{stad.nl}</h2><p>{stad.tekst}</p>
          {volgende ? <><div className="balk"><i style={{ width: `${Math.min(100, Math.max(0, (100 * (n - stad.woorden)) / (volgende.woorden - stad.woorden)))}%` }} /></div>
            <p className="stil">{n} van {cijfer(volgende.woorden)} woorden tot {volgende.nl}</p></> : <p className="stil">Je hebt alle steden bezocht.</p>}</section>
        <section className="kaart"><p className="label">Weekmissie</p><h2>{m.tekst}</h2><div className="balk"><i style={{ width: `${(100 * m.stand) / m.doel}%` }} /></div><p className="stil">{m.klaar ? 'Gehaald!' : `${m.stand} van ${m.doel}`}</p></section>
        <section className="kaart rij"><h2>Totaal</h2><p className="reuzen klein">{cijfer(totaalXp(s))}<small>XP</small></p></section>
      </div>
    </div>
  </main>
}
