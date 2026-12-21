---
description: Stijlgids en ontwerprichtlijnen voor alle interactieve 3D-aardrijkskundemodellen (GeoAtlas 3D) in dit project.
---

# GeoAtlas 3D — Ontwerp- en Stijlgids voor 3D-Modellen

Volg deze richtlijnen altijd bij het ontwerpen, bouwen of aanpassen van interactieve 3D-leermodellen in deze repository.

## 1. Kernidentiteit

Elk 3D-model is een **interactieve geologische museummaquette in een redactionele schoolatlas-stijl** (*GeoAtlas 3D Editorial & Geological Museum Theme*).
- Geen neon, geen futuristische/sci-fi game-UI en geen glimmend plastic.
- Rustige, hoogwaardige uitstraling van een natuurhistorisch museum, klassieke schoolatlas en architecturale reliëfmaquette.
- Referentiemodellen in deze repo: `rivier-stroomgebied-3d/`, `aanslibbingskust-3d/`, `afbraakkust-3d/`, `gletsjer-simulatie-3d/`, `vulkanen-3d/` en `subduction-zone-3d/`.

---

## 2. 3D-Vormgeving, Materialiteit & Sfeer

### Maquette & Geologische Dwarsdoorsnede
- **Uitgesneden 3D-blokdiagram (diorama):** Presenteer het landschap als een strak afgesneden rechthoekig blok op een solide, donkere grondplaat/sokkel.
- **Zichtbare gesteentelagen (geological skirt):** De vier verticale zijwanden tonen gelaagde, licht golvende ondergrondlagen (bijv. moedergesteente, kalksteen, zandsteen, klei, alluvium, toplaag) met subtiele diepteschaduw.
- **Opengewerkte doorsnede (cutaway):** Bij modellen met ondergrondse of interne processen (subductie, magmakamer/vulkaan, firn/smeltwater) is een schakelbare of opengewerkte dwarsdoorsnede verplicht.
- **Waterblokken:** Rivieren, zeeën en meren hebben bij de snijranden een semi-transparante waterwand zodat diepte en onderwaterreliëf zichtbaar blijven.

### Materialen, Kleuren & Texturen
- **Matte, tactiele oppervlakken:** Hoge `roughness` (~`0.85`–`0.95`) en lage `metalness` (~`0.02`).
- **Ingetogen aardetinten:** Diep bosgroen, warm oker en zand, verweerd rots- en basaltgrijs, helder sneeuwwit en gedempt oceaan-/rivierblauw.
- **Procedurele opbouw:** Gebruik WebGL/Three.js met zelf gegenereerde Canvas-texturen (bump/normal/deeltjes/wolken), `vertexColors` en simplex/fBm-ruis (`noise.js`), zonder zware externe 3D-bestanden.

### Belichting & Renderer
- **Renderer-instellingen:** `antialias: true`, `pixelRatio` begrensd op max `1.75`–`2`, `shadowMap` met `PCFSoftShadowMap`, `outputEncoding = THREE.sRGBEncoding`, `toneMapping = THREE.ACESFilmicToneMapping` (`toneMappingExposure` ~`1.03`–`1.08`).
- **Driepunts-daglicht/studiobelichting:**
  1. `HemisphereLight` voor zachte hemel-/grondinvulling.
  2. Warm zonlicht (`DirectionalLight`, bijv. `#fff5e4` / `#fff1da`) met zachte schaduwen.
  3. Koel tegenlicht / fill-light (`DirectionalLight`, bijv. `#c2d8eb` / `#b9d0e2`).
- **Achtergrond & mist:**
  - Museummaquette: warm gebroken wit atlastpapier (`#EBE7DC` / `#F6F4EE`) met lichte `FogExp2`.
  - Open kust-/berglandschap: zacht atmosferisch daglicht (`#D5E3EE`) eventueel met subtiele sky dome.
  - Wereldbol / ruimte-schaal: diep oceaandonker (`#0B1722`).

### Dynamiek & Animatie
- Maak aardrijkskundige processen **zichtbaar in beweging**: stromend water, golfslag, sedimenttransport of deeltjesstromen, verschuivende sneeuwgrens, tijdlijn-evolutie (groei, erosie, instorting) of seizoensverandering.

---

## 3. UI-Vormgeving & Typografie (GeoAtlas Editorial Theme)

### Vaste CSS-kleurvariabelen
```css
--bg-paper: #F6F4EE;
--bg-paper-elevated: #FAF9F5;
--bg-paper-tint: #ECE8DD;
--bg-panel: rgba(250, 249, 245, 0.94);

--ink-ocean: #122634;
--ink-ocean-deep: #0D1C27;
--green-deep: #214037;
--green-hover: #18312A;
--sand-accent: #C9B28A;
--sand-deep: #967D54;
--slate-volcanic: #3E4347;
--slate-muted: #5F666C;
--accent-sea: #1E5372;

--border-hairline: rgba(18, 38, 52, 0.14);
--border-strong: rgba(18, 38, 52, 0.26);
--radius-xs: 3px;
--radius-sm: 5px;
```

### Typografie
- **Koppen & titels:** `'Newsreader', Georgia, serif`
- **Broodtekst & knoppen:** `'IBM Plex Sans', sans-serif`
- **Meetwaarden, fasetellers, schalen & badges:** `'IBM Plex Mono', monospace`

### Vaste Schermindeling
1. **Bovenbalk (`#top-bar`):**
   - Links: fijn lijntekening-SVG-icoon (`.brand-icon`), titel in `Newsreader` en korte subtitel.
   - Midden (`#section-nav`): **genummerde fase-/onderdeeltabs** (`.sec-pill` met `.sec-num` in mono; actief = `--green-deep` met `--sand-accent` nummer).
   - Rechts (`.top-actions`): compacte actieknoppen (`Begrippen`, `Afspelen`/`Volg...`, `Doorsnede`/`Zones`, `Samenvatting`, `Labels`).
2. **Linker inklapbaar uitlegpaneel (`#info-panel` — Museum Exhibit Sheet):**
   - Mat-transparant papieren paneel met haarlijn-rand en inklapknop (`I`).
   - Vaste inhoudsopbouw:
     - Fase-/onderdeelbadge + titel (`Newsreader`).
     - Kernachtige samenvatting (lead) + verdiepende tekst.
     - **2×2 grid met live meetwaarden** (`.metrics-grid`, waarden in `IBM Plex Mono`).
     - **Interactieve bedieningsbox** (`.control-box`): tijdlijn-, traject- of seizoensschuif, bij voorkeur met een **compact live SVG-profiel** (lengte- of dwarsprofiel), tick-knoppen en afspeelsnelheid (`0,5×`, `1×`, `2×`).
     - Kernpuntenlijst, klikbare begrippen-chips en leerdoelen.
     - Vorige / volgende fase-navigatie.
3. **Onderste camerabalk:**
   - Vaste camerapresets (zoals `Overzicht`, specifieke deelzones of doorsnede), zoom-in/uit, reset en waar zinvol vliegmodus (`WASD`), met subtiele bedieningshint.
   - Kader de camera-doelpunten zo dat het 3D-model vrij staat rechts naast het linker uitlegpaneel.

---

## 4. Interactie, Hotspots & Modals

- **3D-labels / Hotspots:** Geprojecteerde DOM-labels met pulserend puntje en anti-overlap spreiding in schermruimte. Klikken opent/sluit een rustige uitleg-popup **zonder de camera abrupt weg te trekken**.
- **Praktijkfoto's & Lightbox:** Waar relevant bevatten hotspot-popups of fasekaarten een klikbare praktijkfoto of schematisch diagram dat opent in een lightbox.
- **Begrippenlijst-modal:** Doorzoekbaar én filterbaar op **niveau (`onderbouw` / `bovenbouw`)** en op fase/onderdeel.
- **Samenvatting-modal:** Overzichtelijke procesketen of vergelijkingstabel die het hele onderwerp in één oogopslag samenvat.

---

## 5. Didactiek (VO Aardrijkskunde)

- **Taal:** Helder, verzorgd Nederlands, afgestemd op het voortgezet onderwijs (onderbouw én bovenbouw).
- **Concrete casus:** Koppel theorie aan een herkenbaar echt gebied (bijv. Rijn Alpen → Noordzee, Dune du Pilat, Peru-Chilitrog, Alpengletsjer).
- **Samenhang:** Elk vakbegrip in `data.js` sluit direct aan op wat zichtbaar is in het 3D-model, inclusief expliciete leerdoelen.

---

## 6. Technische Architectuur

- **Vanilla HTML / CSS / JS + Three.js** zonder build-stap, direct statisch te openen en hosten.
- **Zelfstandige map per model** (`<onderwerp>-3d/`) met vaste modulaire structuur:
  - `index.html`
  - `css/style.css`
  - `js/app.js` (hoofdapplicatie, renderer, belichting, UI-koppeling en animatielus)
  - `js/data.js` (gescheiden didactische data: fasen/onderdelen, hotspots, begrippen met niveau, leerdoelen, samenvatting)
  - `js/noise.js` (deterministische ruis- en math-helpers)
  - `js/textures.js` (procedurele Canvas PBR/bump/deeltjestexturen)
  - `js/terrain.js` (terreinmesh + geologische dwarsdoorsnede-wanden)
  - `js/camera.js` (soepele orbit/pan/zoom + presets)
  - `js/hotspots.js` (3D-projectie & anti-overlap labels)
  - Domeinmodules naar behoefte (bijv. `ocean.js`, `river.js`, `processes.js`, `vegetation.js`, `atmosphere.js`)
  - `img/` (optionele praktijkfoto's/diagrammen voor popups en lightbox)
