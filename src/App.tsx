import { useEffect, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { huidig, rondAf, startSessie, useStaat, wijzigActief, type Uitslag } from './opslag'
import { tik } from './logica/sessie'
import { ontgrendel, stop } from './spraak'
import type { SessieSoort } from './logica/types'
import { Start } from './schermen/Start'
import { SessieScherm } from './schermen/Sessie'
import { Klaar } from './schermen/Klaar'
import { Reis } from './schermen/Reis'
import { Voortgang } from './schermen/Voortgang'
import { Instellen } from './schermen/Instellen'

const TABS = [['start', 'Vandaag', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'], ['reis', 'Reis', 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14'],
  ['voortgang', 'Voortgang', 'M5 20v-7M12 20V5M19 20v-10'], ['instellen', 'Instellen', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4']] as const
type Tab = (typeof TABS)[number][0]

let ververs: (() => void) | null = null

export function App() {
  const s = useStaat()
  const [tab, zetTab] = useState<Tab>('start')
  const [bezig, zetBezig] = useState(false)
  const [uitslag, zetUitslag] = useState<Uitslag | null>(null)
  const [update, zetUpdate] = useState(false)

  useEffect(() => {
    const sw = registerSW({ onNeedRefresh() { ververs = () => void sw(true); zetUpdate(true) } })
  }, [])
  // Bijwerken gebeurt alleen als je niet aan het leren bent.
  useEffect(() => { if (update && s.geladen && !s.actief && !uitslag) ververs?.() }, [update, s.geladen, s.actief, uitslag])

  const sluit = () => { stop(); zetBezig(false); const u = rondAf(); if (u) zetUitslag(u); zetTab('start') }

  // Een sessie die liep toen de app werd gesloten en waarvan de tijd om is: bewaren wat er was.
  useEffect(() => {
    if (!s.geladen || !huidig().actief) return
    wijzigActief(a => tik(a, Date.now()))
    if (huidig().actief?.fase === 'klaar') sluit()
    // eslint-disable-next-line
  }, [s.geladen])

  if (!s.geladen) return <main className="scherm" aria-busy="true" />
  const start = (t: SessieSoort) => { ontgrendel(); zetUitslag(null); startSessie(t); zetBezig(true); window.scrollTo(0, 0) }
  const fout = s.fout && <p className="melding fout" role="alert">{s.fout}</p>

  if (bezig && s.actief) return <>{fout}<SessieScherm klaar={sluit} /></>
  if (uitslag) return <>{fout}<Klaar u={uitslag} door={start} terug={() => zetUitslag(null)} naarReis={() => { zetUitslag(null); zetTab('reis') }} /></>
  return <div className="schil">
    {fout}
    {tab === 'start' && <Start start={start} hervat={() => { ontgrendel(); zetBezig(true) }} naarInstellen={() => zetTab('instellen')} />}
    {tab === 'reis' && <Reis />}
    {tab === 'voortgang' && <Voortgang />}
    {tab === 'instellen' && <Instellen />}
    <nav className="tabs" aria-label="Hoofdmenu">
      {TABS.map(([id, naam, d]) => <button key={id} className={tab === id ? 'aan' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => { zetTab(id); window.scrollTo(0, 0) }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>{naam}</button>)}
    </nav>
  </div>
}
