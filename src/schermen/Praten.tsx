import { useRef, useState } from 'react'
import { huidig, stelIn, useStaat, vindKaart, wijzigActief } from '../opslag'
import { kaal, TEKSTEN } from '../inhoud'
import { maakPrompt, maakTweedePrompt } from '../logica/prompt'
import { promptMinuten } from '../logica/tijd'
import { dag, verschil } from '../logica/datum'
import { Zinnen } from './deel'

function recenteWoorden(): string[] {
  const uit: string[] = []
  for (const b of [...huidig().beoordelingen].reverse()) {
    const k = vindKaart(b.kaart), w = k && (kaal(k.woord) || k.it)
    if (w && !uit.includes(w)) uit.push(w)
    if (uit.length >= 20) break
  }
  return uit
}

export function Praten({ onderwerp, einde, klaar }: { onderwerp: string; einde: number; klaar: () => void }) {
  const s = useStaat(), a = s.actief!
  const t = TEKSTEN.find(x => x.id === onderwerp)!
  const [handmatig, zetHandmatig] = useState<string | null>(null)
  const veld = useRef<HTMLTextAreaElement>(null)
  const vorm = s.instellingen.praatvorm
  const ronde2 = a.praten > 0

  const kopieer = async () => {
    const minuten = promptMinuten(Date.now(), einde)
    const eerste = s.sessies[0]?.datum ?? dag(Date.now())
    const dagen = verschil(eerste, dag(Date.now())) + 1
    const p = ronde2 ? maakTweedePrompt(minuten)
      : maakPrompt({ situatie: t.praten.situatie, rol: t.praten.rol, woorden: recenteWoorden(), minuten, vorm, beginner: dagen <= 42, dagen })
    try { await navigator.clipboard.writeText(p); zetHandmatig(null) } catch { zetHandmatig(p); setTimeout(() => veld.current?.select()) }
    wijzigActief(x => ({ ...x, gesprekBezig: true }))
  }
  const klaarMetGesprek = () => {
    wijzigActief(x => ({ ...x, praten: x.praten + 1, gesprekBezig: false }))
    if (ronde2 || einde - Date.now() < 180000) klaar()
  }

  if (a.gesprekBezig) return <>
    <div className="inhoud">
      <h2>{handmatig ? 'Kopieer deze tekst zelf' : 'De prompt is gekopieerd'}</h2>
      {handmatig && <textarea ref={veld} readOnly value={handmatig} rows={8} aria-label="Prompt" />}
      <ol className="stappen"><li>Open de Claude-app{ronde2 ? ' en ga terug naar hetzelfde gesprek' : ' en begin een nieuw gesprek'}.</li><li>Plak de prompt en voer het gesprek.</li><li>Kopieer aan het eind je 3 fouten en kom hier terug.</li></ol>
      <a className="knop licht" href="https://claude.ai/new" target="_blank" rel="noreferrer">Open Claude</a>
      <h3>Spiekzinnen</h3><Zinnen zinnen={t.praten.zinnen} />
    </div>
    <div className="onder"><button className="knop" onClick={kopieer}>Kopieer opnieuw</button><button className="knop hoofd" onClick={klaarMetGesprek}>Gesprek klaar</button></div>
  </>

  if (ronde2) return <>
    <div className="inhoud"><h2>Nog een keer, zonder die fouten</h2><p className="uitleg">Er is nog tijd. Doe dezelfde situatie opnieuw en let op je 3 fouten. Plak de nieuwe prompt in hetzelfde gesprek.</p></div>
    <div className="onder"><button className="knop" onClick={klaar}>Ga verder</button><button className="knop hoofd" onClick={kopieer}>Kopieer prompt</button></div>
  </>

  return <>
    <div className="inhoud">
      <h2>{t.titel}</h2><p>{t.praten.situatie}</p>
      <h3>Handige zinnen</h3><Zinnen zinnen={t.praten.zinnen} />
      <div className="wissel" role="radiogroup" aria-label="Hoe voer je het gesprek?">
        {(['typen', 'praten'] as const).map(v => <button key={v} role="radio" aria-checked={vorm === v} className={vorm === v ? 'aan' : ''} onClick={() => stelIn({ praatvorm: v })}>{v === 'typen' ? 'Ik typ' : 'Ik praat'}</button>)}
      </div>
    </div>
    <div className="onder"><button className="knop hoofd" onClick={kopieer}>Kopieer prompt voor Claude</button></div>
  </>
}
