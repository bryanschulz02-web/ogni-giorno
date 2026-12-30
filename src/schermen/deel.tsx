import { useState } from 'react'
import { useStem, zeg } from '../spraak'

export const cijfer = (n: number) => n.toLocaleString('nl-NL')
export const aantal = (n: number, een: string, meer: string) => `${cijfer(n)} ${n === 1 ? een : meer}`

const Luid = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5zM15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11" /></svg>

export function Audio({ tekst, label = 'Luister', opZin }: { tekst: string | string[]; label?: string; opZin?: (i: number) => void }) {
  const { status } = useStem()
  const uit = status !== 'gevonden'
  return <div className="audio">
    <button className="knop licht" disabled={uit} onClick={() => zeg(tekst, false, opZin)}><Luid />{label}</button>
    <button className="knop licht" disabled={uit} onClick={() => zeg(tekst, true, opZin)}>Langzaam</button>
  </div>
}
export function Speel({ tekst }: { tekst: string }) {
  const { status } = useStem()
  return <button className="speel" disabled={status !== 'gevonden'} aria-label={`Luister: ${tekst}`} onClick={() => zeg(tekst)}><Luid /></button>
}

export function Stemmelding({ meer }: { meer?: () => void }) {
  const { status } = useStem()
  if (status === 'gevonden' || status === 'zoeken') return null
  return <div className="melding" role="alert">
    <strong>Geen Italiaanse stem gevonden</strong>
    <p>{status === 'niet-ondersteund' ? 'Deze browser kan geen tekst voorlezen. Gebruik Safari, Chrome of Edge.' : 'Je kunt leren, maar je hoort nog geen Italiaans. Installeer eerst een Italiaanse stem op dit toestel.'}</p>
    {meer && <button className="knop licht" onClick={meer}>Zo installeer je de stem</button>}
  </div>
}

/** Regels met Italiaans en vertaling, elk met audio. */
export function Zinnen({ zinnen }: { zinnen: [string, string][] }) {
  return <ul className="zinnen">{zinnen.map(([it, nl]) => <li key={it}><Speel tekst={it} /><div><b lang="it">{it}</b><span>{nl}</span></div></li>)}</ul>
}

/** Zin voor zin naspreken. */
export function Naspreken({ zinnen, klaar }: { zinnen: [string, string][]; klaar: () => void }) {
  const [i, zetI] = useState(0)
  const [it, nl] = zinnen[i]
  return <>
    <div className="inhoud"><h2>Zeg na</h2><p className="uitleg">Luister, en zeg de zin hardop. Doe het gerust twee keer.</p>
      <article className="kaart midden" key={i}><p className="groot" lang="it">{it}</p><p className="vertaling">{nl}</p></article>
      <Audio tekst={it} />
      <p className="stil">{i + 1} van {zinnen.length}</p></div>
    <div className="onder"><button className="knop hoofd" onClick={() => {
      if (i + 1 < zinnen.length) { zetI(i + 1); zeg(zinnen[i + 1][0]) } else klaar()
    }}>{i + 1 < zinnen.length ? 'Volgende zin' : 'Klaar'}</button></div>
  </>
}
