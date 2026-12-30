import { useCallback, useEffect, useState } from 'react'
import { huidig, useStaat, wijzigActief, zetFoutenOpen } from '../opslag'
import { kortIn, tik, verder } from '../logica/sessie'
import { alleenKaarten, luisterEinde, VERDELING, voortgang } from '../logica/tijd'
import { stop } from '../spraak'
import { Flashcards } from './Flashcards'
import { Luisteren, Uitspraak } from './Luisteren'
import { Praten } from './Praten'
import { GrammaticaDeel, Toets } from './Grammatica'
import { Fouten } from './Fouten'

const TITEL = { flashcards: 'Flashcards', luisteren: 'Luisteren', praten: 'Praten', uitleg: 'Grammatica', toets: 'Eindbaas', afronden: 'Afronden', klaar: '' }

export function SessieScherm({ klaar }: { klaar: () => void }) {
  const a = useStaat().actief!
  const [nu, zetNu] = useState(Date.now())
  const [inhaal, zetInhaal] = useState(() => huidig().foutenOpen && a.fase === 'flashcards' && a.soort !== 3)

  useEffect(() => {
    const klok = () => {
      const t = Date.now()
      zetNu(t)
      // Weg uit de app telt alleen mee tijdens een gesprek in de Claude-app.
      wijzigActief(x => {
        const n = tik(x, t)
        const actief = document.visibilityState === 'visible' || x.gesprekBezig
        return actief && t - n.laatstActief >= 5000 || n !== x ? { ...n, laatstActief: actief ? t : n.laatstActief } : n
      })
    }
    const h = setInterval(klok, 500)
    document.addEventListener('visibilitychange', klok)
    return () => { clearInterval(h); document.removeEventListener('visibilitychange', klok) }
  }, [])
  // Stoppen bij het opruimen: anders kapt dit de eerste zin van het nieuwe onderdeel af.
  useEffect(() => { window.scrollTo(0, 0); return stop }, [a.fase, a.deel])
  useEffect(() => { if (a.fase === 'klaar') klaar() }, [a.fase, klaar])

  const door = useCallback(() => wijzigActief(x => ({ ...verder(x, Date.now()), laatstActief: Date.now() })), [])
  const inhaalKlaar = useCallback(() => { zetFoutenOpen(false); zetInhaal(false) }, [])
  // De fouten van vorige keer krijgen hooguit een minuut.
  useEffect(() => { if (inhaal && (nu > a.start + 60000 || a.fase !== 'flashcards')) zetInhaal(false) }, [inhaal, nu, a.start, a.fase])

  const eindeDeel = a.blok === 'beide' && a.deel === 'luisteren' && a.hoofdStart ? luisterEinde(a.hoofdStart, a.grenzen) : a.grenzen.hoofdblok
  const over = eindeDeel - nu
  const deel = a.fase === 'hoofdblok' ? a.deel! : a.fase
  if (a.fase === 'klaar') return null

  return <main className="scherm sessie">
    <header className="kop">
      <div className="rij"><h1>{TITEL[deel]}</h1><button className="stop" onClick={() => wijzigActief(x => ({ ...kortIn(x, Date.now()), laatstActief: Date.now() }))}>{a.fase === 'afronden' || alleenKaarten(a.soort) ? 'Stop' : 'Inkorten'}</button></div>
      <div className="balk dun" role="progressbar" aria-label="Voortgang van je sessie" aria-valuenow={Math.round(100 * voortgang(nu, a.start, a.grenzen))}><i style={{ width: `${100 * voortgang(nu, a.start, a.grenzen)}%` }} /></div>
    </header>
    {a.fase === 'flashcards' && (inhaal
      ? <Fouten titel="Eerst je fouten van vorige keer" max={5} klaar={inhaalKlaar} inhaal />
      : <Flashcards soort={a.soort} klaar={door} />)}
    {deel === 'luisteren' && (a.uitspraak ? <Uitspraak les={a.uitspraak} klaar={door} /> : <Luisteren eerste={a.onderwerpLuisteren!} over={over} soort={a.soort} klaar={door} />)}
    {deel === 'praten' && <Praten onderwerp={a.onderwerpPraten!} einde={a.grenzen.hoofdblok} klaar={door} />}
    {deel === 'uitleg' && <GrammaticaDeel klaar={door} />}
    {deel === 'toets' && <Toets klaar={door} />}
    {a.fase === 'afronden' && <Fouten titel="Wat ging er mis?" max={VERDELING[a.soort].maxFouten} klaar={door} />}
  </main>
}
