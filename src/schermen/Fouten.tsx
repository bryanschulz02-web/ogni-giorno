import { bewaarFouten, useStaat, wijzigActief } from '../opslag'
import { leesFouten } from '../logica/prompt'

/** Fouten plakken of typen. Het concept staat in de sessie, dus ook als de tijd om is gaat er niets verloren. */
export function Fouten({ titel, max, klaar, inhaal }: { titel: string; max: number; klaar: () => void; inhaal?: boolean }) {
  const a = useStaat().actief!
  const gelezen = leesFouten(a.concept, max)
  const zet = (concept: string) => wijzigActief(x => ({ ...x, concept }))
  const vrij = a.suggesties.filter(s => !a.concept.includes(s))
  const bewaar = () => {
    const n = bewaarFouten(a.concept, max)
    wijzigActief(x => ({ ...x, concept: '', foutenBewaard: x.foutenBewaard + (inhaal ? 0 : n) }))
    klaar()
  }
  return <>
    <div className="inhoud"><h2>{titel}</h2>
      <p className="uitleg">Plak of typ hooguit {max} fouten, elk op een eigen regel: goed Italiaans = Nederlands. Ze worden flashcards.</p>
      <textarea rows={4} value={a.concept} onChange={e => zet(e.target.value)} placeholder="Vorrei un caffè = Ik wil graag een koffie" aria-label="Je fouten" autoCapitalize="sentences" autoCorrect="off" spellCheck={false} />
      {vrij.length > 0 && <div className="tips"><p className="stil">Net gemist, tik om toe te voegen:</p>{vrij.slice(0, 5).map(s => <button key={s} className="tip" lang="it" onClick={() => zet((a.concept.trim() ? a.concept.trim() + '\n' : '') + s)}>+ {s.split(' = ')[0]}</button>)}</div>}
      {gelezen.length > 0 && <ul className="zinnen gelezen">{gelezen.map(f => <li key={f.it}><div><b lang="it">{f.it}</b><span>{f.nl}</span></div></li>)}</ul>}
      {a.concept.trim() && !gelezen.length ? <p className="uitleg">Zet een = tussen het Italiaans en het Nederlands.</p> : null}
    </div>
    <div className="onder"><button className="knop hoofd" onClick={bewaar}>{gelezen.length ? `Bewaar ${gelezen.length === 1 ? '1 kaart' : gelezen.length + ' kaarten'}` : 'Geen fouten, ga verder'}</button></div>
  </>
}
