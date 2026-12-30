# Ogni giorno

Elke dag Italiaans leren in 15, 20 of 30 minuten. Een installeerbare webapp die offline werkt, zonder account of server. Je voortgang staat alleen op je eigen toestel.

## Woorden toevoegen

Alle kaarten staan in `src/data/kaarten.json`. De volgorde in het bestand is de leervolgorde. Voeg een regel toe:

```json
{"id": "il-gatto-nero", "woord": "il gatto", "betekenis": "de kat", "it": "Il gatto dorme.", "nl": "De kat slaapt.", "soort": "zelfstandig naamwoord", "thema": "natuur", "blok": 3}
```

- Verander nooit een bestaand `id`: daar hangt je voortgang aan.
- Geef een zelfstandig naamwoord altijd een lidwoord, en zet een werkwoord altijd in een zin.
- Twijfel je? Zet er `"twijfel": "waarom"` bij.

Na het opslaan op GitHub controleren de tests het bestand en komt de nieuwe versie vanzelf online.

De andere bestanden in `src/data`: `teksten.json` (luisteren en praten), `uitspraak.json`, `grammatica.json` en `woordenboek.json` (betekenis bij het aantikken van een woord).

## Ontwikkelen

```
npm install
npm run dev
npm test
npm run build
```

De regels voor tijd, herhaling, hoofdblok, streak, weekdoel en XP staan in `src/logica`, los van de schermen, met tests in `tests`.

De kaart van Italië komt van Natural Earth (publiek domein).
