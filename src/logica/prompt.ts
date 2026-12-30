export interface PromptInvoer {
  situatie: string; rol: string; woorden: string[]; minuten: number; vorm: 'typen' | 'praten'; beginner: boolean; dagen: number
}

export function maakPrompt(p: PromptInvoer): string {
  return `Je bent mijn Italiaanse gesprekspartner. We doen een rollenspel.

Over mij
- Ik spreek Nederlands en leer Italiaans. Niveau: ${p.beginner ? 'absolute beginner (A0), nog maar net begonnen' : 'beginner (A1), op weg naar A2'}. Ik leer nu ${p.dagen} ${p.dagen === 1 ? 'dag' : 'dagen'}.
- Woorden die ik pas heb geleerd: ${p.woorden.length ? p.woorden.join(', ') : 'nog geen'}.

De situatie
- ${p.situatie}
- Jij speelt: ${p.rol}.

Zo werkt het
- We hebben ${p.minuten} minuten. ${p.vorm === 'typen' ? 'Ik typ mijn antwoorden.' : 'Ik praat met spraak. Schrijf en praat dus zonder opmaak.'}
- Schrijf korte, eenvoudige zinnen: hooguit 8 woorden, één of twee zinnen per beurt. Stel steeds één vraag.
- Gebruik zo veel mogelijk de woorden die ik al ken.${p.beginner ? '\n- Zet na elke Italiaanse zin de Nederlandse vertaling tussen haakjes. Loop ik vast, geef dan een voorbeeldzin die ik kan nazeggen.' : '\n- Antwoord in het Italiaans. Vertaal alleen als ik erom vraag of vastloop.'}
- Maak ik een fout, geef dan eerst kort de juiste zin en ga daarna verder met het rollenspel.
- Na ongeveer ${Math.max(4, Math.round(p.minuten * 1.5))} beurten, of als ik "stop" zeg, sluit je af.

Aan het eind
- Geef mijn 3 belangrijkste fouten, elk op een eigen regel en precies zo:
juiste Italiaanse zin = Nederlandse vertaling
- Zet er geen nummers, opsommingstekens of extra uitleg bij. Had ik minder fouten, vul dan aan met nuttige zinnen uit dit gesprek.

Begin nu als ${p.rol} met een korte eerste zin.`
}

export function maakTweedePrompt(minuten: number): string {
  return `We doen dezelfde situatie nog een keer, ongeveer ${minuten} minuten. Ik probeer nu mijn 3 fouten van net niet meer te maken. Let daar speciaal op en zeg het als het goed gaat. Geef aan het eind weer mijn belangrijkste fouten, elk op een eigen regel: juiste Italiaanse zin = Nederlandse vertaling. Begin opnieuw met je eerste zin.`
}

/** Leest regels als "Vorrei un caffè = Ik wil graag een koffie" uit geplakte tekst. */
export function leesFouten(tekst: string, max: number): { it: string; nl: string }[] {
  const uit: { it: string; nl: string }[] = []
  for (const ruw of tekst.split('\n')) {
    const regel = ruw.replace(/[*_`"“”„]/g, '').replace(/^\s*(?:[-•–]|\d+[.)])\s*/, '').trim()
    const m = regel.match(/^(.+?)\s*(?:=|→|->|–|—)\s*(.+)$/)
    if (!m) continue
    const it = m[1].trim(), nl = m[2].trim()
    if (it && nl && !uit.some(u => u.it.toLowerCase() === it.toLowerCase())) uit.push({ it, nl })
    if (uit.length >= max) break
  }
  return uit
}
