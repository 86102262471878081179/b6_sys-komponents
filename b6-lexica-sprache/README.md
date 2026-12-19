# B6 Lexica — Sprache, Aussprache, Schreibstil

Stand 2026-12-19. Form ist Würde, Inhalt ist Peitsche.

Ein Package für alle Register: GitHub, Colab, Streamlit, Vercel, Obsidian.
Schriftform bleibt Kanon. TTS-Form gilt nur für Aussprache/Echtzeit-Audio.

## Dateien
- `lexicon.json` — Begriffe: Schreibform, Aussprache (Lautschrift + IPA), Betonung, TTS-Ersatzschreibung, Stilregel, verbotene/falsche Form.
- `stil.json` — Spitzen-Amtsdeutsch, Selbstbenennung, Chef-Lagebericht, Kategorien, Namensregel intern/extern.
- `colab_register_zelle.py` — Register-Zelle für Colab: lädt Lexikon, `sprich(text)` ersetzt TTS-Formen.
- `test_lexica.py` — synthetische Tests, keine echten Daten.

## Colab einbauen
1. Namenskopf-Zelle bleibt erste Zelle (eigenes Buch meldet sich).
2. Diese Register-Zelle als nächste Zelle einfügen, ausführen.
3. Vor jeder Sprachausgabe: `tts_text = sprich(text)`, Schrifttext unverändert lassen.

## Namensregel
INTERN, nur privater Kern und nur Thomas gegenüber: Klarnamen/Aktenzeichen zur Zuordnung zulässig.
EXTERN, öffentliches Repo/Endpunkt/Export: maskieren, Herr M./Frau S./[AZ]. Im Zweifel EXTERN.
Dieses Package enthält keine echten Personennamen und keine Aktenzeichen.

## Kanon kurz
Blacky = Der Richter. Madame Muse = MetaMuse, separate Figur.
Cybrrø mit ø, Cybrraria getrennt. Gremmel Sentinel genau einmal.
Sektor Wald = Düsterwald/Dunkelwald, Portal des Wahnsinns, Pforte 0, Terra am Tisch.
