import { useRef, useState } from 'react'
import { exporteer, importeer, stelIn, useStaat, verwijderEigen } from '../opslag'
import { dag } from '../logica/datum'
import { gekozenStem, opnieuwZoeken, useStem, zeg } from '../spraak'
import { kaal } from '../inhoud'

const DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag']

export function Instellen() {
  const s = useStaat(), i = s.instellingen, st = useStem(), stem = gekozenStem()
  const bestand = useRef<HTMLInputElement>(null)
  const [bericht, zetBericht] = useState('')
  const [klaarstaan, zetKlaarstaan] = useState<string | null>(null)

  const exp = async () => {
    const naam = `ogni-giorno-${dag(Date.now())}.json`, f = new File([exporteer()], naam, { type: 'application/json' })
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); zetBericht('Back-up gemaakt.') } catch (e) { if ((e as Error).name !== 'AbortError') zetBericht('Delen lukte niet. Probeer het opnieuw.') }
      return
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = naam; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    zetBericht(`Back-up opgeslagen als ${naam}.`)
  }
  const imp = async (vervang: boolean) => {
    try { await importeer(klaarstaan!, vervang); zetBericht(vervang ? 'Back-up teruggezet.' : 'Voortgang samengevoegd.') } catch (e) { zetBericht((e as Error).message) }
    zetKlaarstaan(null)
  }

  return <main className="scherm">
    <h1>Instellen</h1>
    <section className="kaart"><h2>Weekdoel</h2><div className="stapper"><button className="knop" aria-label="15 minuten minder" disabled={i.weekdoel <= 15} onClick={() => stelIn({ weekdoel: i.weekdoel - 15 })}>−</button><p className="reuzen klein">{i.weekdoel}<small>min</small></p><button className="knop" aria-label="15 minuten meer" disabled={i.weekdoel >= 600} onClick={() => stelIn({ weekdoel: i.weekdoel + 15 })}>+</button></div>
      <label className="veld">Grammatica en toets op<select value={i.toetsdag} onChange={e => stelIn({ toetsdag: +e.target.value })}>{[1, 2, 3, 4, 5, 6, 0].map(d => <option key={d} value={d}>{DAGEN[d]}</option>)}</select></label></section>

    <section className="kaart"><h2>Stem</h2>
      {st.status === 'gevonden' ? <>
        <label className="veld">Italiaanse stem<select value={stem?.voiceURI} onChange={e => { stelIn({ stem: e.target.value }); setTimeout(() => zeg('Ciao! Impariamo un po\' di italiano.')) }}>{st.stemmen.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name}{v.localService ? '' : ' (alleen online)'}</option>)}</select></label>
        <label className="veld">Tempo<select value={i.tempo} onChange={e => { stelIn({ tempo: +e.target.value }); setTimeout(() => zeg('Ciao! Impariamo un po\' di italiano.')) }}><option value={0.75}>rustig</option><option value={0.9}>normaal</option><option value={1}>vlot</option></select></label>
        {stem && !stem.localService && <p className="uitleg">Deze stem werkt alleen met internet. Installeer een stem op je toestel om ook offline te luisteren.</p>}
      </> : <p role="alert"><b>Geen Italiaanse stem gevonden op dit toestel.</b> {st.status === 'niet-ondersteund' && 'Deze browser kan niet voorlezen.'}</p>}
      <details open={st.status === 'ontbreekt'}><summary>Een Italiaanse stem installeren</summary>
        <p><b>iPhone:</b> Instellingen, Toegankelijkheid, Lees en spreek (of Gesproken materiaal), Stemmen, Italiaans. Download bijvoorbeeld Alice of Federica. Sluit de app daarna helemaal en open hem opnieuw.</p>
        <p><b>Windows:</b> Instellingen, Tijd en taal, Spraak, Stemmen toevoegen, Italiaans. Start daarna de browser opnieuw.</p>
        <p><b>Mac:</b> Systeeminstellingen, Toegankelijkheid, Gesproken materiaal, Systeemstem, Beheer stemmen, Italiaans.</p>
        <p>Hoor je niets op je iPhone? Zet het geluid aan met de schakelaar of actieknop en zet het volume hoger.</p>
        <button className="knop licht" onClick={opnieuwZoeken}>Zoek opnieuw</button></details></section>

    <section className="kaart"><h2>Back-up</h2><p>Je voortgang staat alleen op dit toestel. Je telefoon en pc hebben dus elk hun eigen voortgang. Exporteer op het ene toestel en importeer op het andere om ze samen te voegen.</p>
      <div className="knoppen"><button className="knop" onClick={exp}>Exporteer</button><button className="knop" onClick={() => bestand.current?.click()}>Importeer</button></div>
      <input ref={bestand} type="file" accept=".json,application/json" hidden aria-label="Back-upbestand" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { zetKlaarstaan(await f.text()); zetBericht('') } }} />
      {klaarstaan && <div className="melding"><p>Samenvoegen behoudt alles van beide toestellen. Vervangen wist wat hier staat.</p><div className="knoppen"><button className="knop" onClick={() => imp(true)}>Vervang alles</button><button className="knop hoofd" onClick={() => imp(false)}>Voeg samen</button></div></div>}
      {bericht && <p role="status">{bericht}</p>}</section>

    <section className="kaart"><h2>Eigen kaarten</h2>{s.eigen.length ? <ul className="zinnen">{s.eigen.map(k => <li key={k.id}><div><b lang="it">{kaal(k.woord) || k.it}</b><span>{k.betekenis || k.nl}</span></div><button className="sluit" aria-label={`Verwijder ${k.it}`} onClick={() => confirm(`“${k.it}” verwijderen?`) && verwijderEigen(k.id)}>×</button></li>)}</ul> : <p className="stil">Je fouten en bewaarde woorden komen hier.</p>}</section>

    <section className="kaart"><h2>Installeren</h2><p><b>iPhone:</b> open deze pagina in Safari, tik op Deel en kies Zet op beginscherm. Doe dit voor je eerste sessie: de geïnstalleerde app heeft een eigen opslag.</p><p><b>Pc:</b> klik in Chrome of Edge op het installatie-icoon in de adresbalk. Toetsen: spatie draait een kaart om, 1, 2 en 3 beoordelen, R speelt af.</p></section>
  </main>
}
