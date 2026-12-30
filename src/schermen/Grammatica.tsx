import { useMemo, useState } from 'react'
import { huidig, verwerk, vindKaart, wijzigActief } from '../opslag'
import { GRAMMATICA, schud, vulIn } from '../inhoud'
import { grammaticaPunt } from '../logica/hoofdblok'
import { moeilijkste } from '../logica/planning'
import { zeg } from '../spraak'
import { Zinnen } from './deel'
import { Kaart } from './Flashcards'
import { Keuze } from './Luisteren'

export function GrammaticaDeel({ klaar }: { klaar: () => void }) {
  const { punt, reeks, herhaling } = useMemo(() => grammaticaPunt(huidig().sessies, GRAMMATICA.length), [])
  const g = GRAMMATICA[punt]
  const vragen = useMemo(() => schud(g.oefeningen[reeks]).map(o => ({ o, opties: schud([o.goed, ...o.fout]) })), [g, reeks])
  const [i, zetI] = useState(-1)
  const [klaarMet, zetKlaarMet] = useState(false)

  if (i < 0) return <>
    <div className="inhoud"><p className="label">{herhaling ? 'Herhaling' : 'Nieuw punt'}</p><h2>{g.titel}</h2>{g.uitleg.map(u => <p key={u}>{u}</p>)}
      <div className="tabelvak"><table><tbody>{g.tabel.map((r, y) => <tr key={y}>{r.map((c, x) => y === 0 ? <th key={x} scope="col">{c}</th> : x === 0 ? <th key={x} scope="row">{c}</th> : <td key={x} lang="it">{c}</td>)}</tr>)}</tbody></table></div>
      <Zinnen zinnen={g.voorbeelden} /></div>
    <div className="onder"><button className="knop hoofd" onClick={() => zetI(0)}>Oefenen</button></div>
  </>
  const { o, opties } = vragen[i]
  return <>
    <div className="inhoud"><p className="stil">{i + 1} van {vragen.length}</p>
      <article className="kaart midden"><p className="groot" lang="it">{klaarMet ? vulIn(o) : o.zin.replace('___', '…')}</p><p className="vertaling">{o.nl}</p></article>
      <Keuze key={i} lang="it" opties={opties} goed={o.goed} opKeuze={juist => {
        zetKlaarMet(true); zeg(vulIn(o))
        if (!juist) wijzigActief(a => ({ ...a, suggesties: [...a.suggesties, `${vulIn(o)} = ${o.nl}`] }))
      }} /></div>
    <div className="onder"><button className="knop hoofd" disabled={!klaarMet} onClick={() => { zetKlaarMet(false); if (i + 1 < vragen.length) zetI(i + 1); else klaar() }}>{i + 1 < vragen.length ? 'Volgende' : 'Naar de eindbaas'}</button></div>
  </>
}

export function Toets({ klaar }: { klaar: () => void }) {
  const [kaarten] = useState(() => moeilijkste(huidig().standen.filter(s => vindKaart(s.id)), 10))
  const [i, zetI] = useState(-1)
  const [raak, zetRaak] = useState(0)
  const n = kaarten.length
  if (i < 0) return <>
    <div className="inhoud baas"><Baas leven={1} /><h2>Il Professor Scordatutto</h2>
      <p className="uitleg midden">{n ? `“Professor Vergeet-alles” kiest je ${n} moeilijkste kaarten. Elk goed antwoord is een treffer.` : 'Er zijn nog geen kaarten voor de eindbaas. Volgende week weer.'}</p></div>
    <div className="onder"><button className="knop hoofd" onClick={() => { if (!n) klaar(); else { zetI(0); wijzigActief(a => ({ ...a, eindbaas: 0 })) } }}>{n ? 'Begin' : 'Ga verder'}</button></div>
  </>
  if (i >= n) return <>
    <div className="inhoud baas"><Baas leven={1 - raak / n} /><p className="reuzen">{raak}/{n}</p><h2>{raak >= 7 ? 'Eindbaas verslagen!' : 'Goed geoefend'}</h2>
      <p className="uitleg midden">{raak >= 7 ? 'De professor weet even niets meer te vragen.' : 'De gemiste kaarten komen vanzelf terug. Volgende week een nieuwe ronde.'}</p></div>
    <div className="onder"><button className="knop hoofd" onClick={klaar}>Verder</button></div>
  </>
  const st = kaarten[i], k = vindKaart(st.id)!
  return <><div className="baasbalk"><Baas leven={1 - raak / n} /><div className="balk"><i style={{ width: `${100 * (1 - raak / n)}%` }} /></div></div>
    <Kaart key={i} k={k} richting={st.richting} opOordeel={o => {
      verwerk(k.id, o, true)
      if (o !== 'niet') { zetRaak(raak + 1); wijzigActief(a => ({ ...a, eindbaas: (a.eindbaas ?? 0) + 1 })) }
      zetI(i + 1)
    }} /></>
}

function Baas({ leven }: { leven: number }) {
  return <svg className={'baasfiguur' + (leven <= 0.3 ? ' duizelig' : '')} viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="66" r="42" fill="#ffd23f" /><path d="M18 40l42-20 42 20-42 18z" fill="#f4efe4" /><path d="M96 42v22" stroke="#f4efe4" strokeWidth="4" strokeLinecap="round" />
    <g fill="none" stroke="#15130f" strokeWidth="5" strokeLinecap="round"><circle cx="45" cy="70" r="10" /><circle cx="75" cy="70" r="10" /><path d="M55 70h10" />
      <path d={leven <= 0.3 ? 'M48 94q12-9 24 0' : 'M48 91q12 8 24 0'} /></g></svg>
}
