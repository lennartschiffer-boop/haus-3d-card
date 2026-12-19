# Haus 3D Card

Interaktives 3D-Modell unseres Hauses als Dashboard-Karte für Home Assistant.

- Ansichten **Außen**, **EG** und **OG** (Wände im Schnitt, Blick in die Räume)
- Lampen zeigen ihren echten Zustand, ihre Farbe und Helligkeit. **Tippen** schaltet, **lang drücken** öffnet die Details
- Rollläden fahren im Modell mit. Tippen auf ein Fenster öffnet den Rollladen
- Sonnenstand live von `sun.sun` (mit Schatten), Wetter von `weather.forecast_home` (Wolken, Regen, Schnee, Nebel, Gewitter)
- Raumtemperaturen der Proxon-Thermostate in den Etagenansichten
- **Prüfmodus**: nummeriert alle Lampen einer Ansicht und lässt die echte Lampe blinken, um die Zuordnung zu prüfen
- Schaltet `light`- und `switch`-Entitäten (z. B. Shelly-Stufenleuchten)

## Installation (HACS)

1. HACS → Menü oben rechts → **Benutzerdefinierte Repositories** → Adresse dieses Repositorys einfügen, Typ **Dashboard**
2. **Haus 3D Card** herunterladen (die Ressource wird automatisch eingetragen)
3. Karte hinzufügen:

```yaml
type: custom:haus-3d-card
```

Für ein Wandtablet am besten eine eigene Ansicht im Typ **Panel** anlegen und die Höhe an den Bildschirm anpassen:

```yaml
type: custom:haus-3d-card
height: calc(100vh - 56px)
```

## Optionen

| Option | Standard | Bedeutung |
|---|---|---|
| `height` | `560` | Höhe in Pixeln oder als CSS-Wert |
| `view` | `aussen` | Startansicht: `aussen`, `eg` oder `og` |
| `weather_entity` | `weather.forecast_home` | Wetter-Entität |
| `sun_entity` | `sun.sun` | Sonnen-Entität |
| `labels` | `true` | Raumnamen und Temperaturen anzeigen |
| `x_azimuth` | `202` | Himmelsrichtung der Hauslängsachse Richtung Straße, in Grad (für den Schattenwurf) |
| `max_pixel_ratio` | `1.5` | Renderauflösung; kleiner = schneller auf schwachen Tablets |

## Entwicklung

Das Modell steht in `src/house.js` (Maße aus den Bauantragsplänen, Zuordnung der Lampen und Rollläden).

```bash
npm install
npm run build   # schreibt dist/haus-3d-card.js
```

`demo/index.html` ist eine Vorschau mit simuliertem Home Assistant.
