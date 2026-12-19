// Hausdaten aus den Bauantragsplänen (OKAL Design 05), Maße in Metern.
// Koordinaten im Grundriss: x läuft entlang der Längsseite vom Carport-Ende (x=0, "hinten")
// zur Straße (x=L, "vorne"); z läuft von der Terrassenseite (z=0, Südost) zur Eingangsseite
// (z=W, Nordwest). y ist die Höhe über Oberkante Fertigfußboden EG (±0,00 = 136,95 NHN).

export const D = {
  L: 13.042,          // Hauslänge außen
  W: 7.642,           // Hausbreite außen
  t: 0.346,           // Außenwand
  ti: 0.15,           // Innenwand
  egCeil: 2.97,       // Unterkante Decke EG
  dgY: 3.273,         // OKFF Dachgeschoss
  wallTop: 5.171,     // Dachoberkante an der Außenwand (Traufe)
  ridge: 7.377,       // First
  pitch: 30,
  roofTh: 0.25,
  ovE: 0.55,          // Dachüberstand Traufe
  ovG: 0.36,          // Dachüberstand Ortgang
  ground: -0.35,      // Gelände (136,60 NHN)
  sockel: -0.2,
  doorH: 2.14,
  xAzimuth: 202       // Himmelsrichtung der +x-Achse (Richtung Straße), Grad
};
const tan = Math.tan(D.pitch * Math.PI / 180), cos = Math.cos(D.pitch * Math.PI / 180);
D.tan = tan; D.cos = cos;
export const roofTop = z => D.wallTop + Math.min(z, D.W - z) * tan;
export const roofUnder = z => roofTop(z) - D.roofTh / cos;

// Räume: id = Home-Assistant-Bereich
export const FLOORS = [
  { id: 'eg', name: 'Erdgeschoss', y: 0, rooms: [
    { id: 'wohnzimmer_2', name: 'Wohnzimmer', r: [0.346, 0.346, 4.346, 4.346], climate: 'climate.wohnzimmer_proxon_wohnen' },
    { id: 'essbereich', name: 'Essbereich', r: [4.346, 0.346, 8.846, 3.736] },
    { id: 'kuche_2', name: 'Küche', r: [8.846, 0.346, 12.696, 4.346] },
    { id: 'technik', name: 'Technik', r: [0.346, 4.496, 4.346, 7.296] },
    { id: 'flur', name: 'Flur EG', r: [4.496, 3.886, 10.046, 7.296], climate: 'climate.flur_proxon_diele', pieces: [[4.496, 3.886, 8.696, 7.296], [8.696, 4.496, 10.046, 7.296]], lp: [8.0, 4.6] },
    { id: 'gastebad', name: 'Gästebad', r: [10.196, 4.496, 12.696, 7.296] }
  ]},
  { id: 'og', name: 'Obergeschoss', y: D.dgY, rooms: [
    { id: 'kuche', name: 'Büro', r: [0.346, 0.346, 4.946, 3.716], climate: 'climate.buro_proxon_kind_2' },
    { id: 'schlafzimmer', name: 'Schlafzimmer', r: [5.096, 0.346, 12.696, 3.716], climate: 'climate.schlafzimmer_proxon_schlafen' },
    { id: 'badezimmer', name: 'Badezimmer', r: [0.346, 3.926, 3.691, 7.296], tiles: true, pieces: [[0.346, 3.926, 3.691, 7.296], [3.691, 5.275, 4.346, 7.296]], lp: [1.6, 5.4] },
    { id: 'flur_og', name: 'Flur OG', r: [3.841, 3.926, 8.446, 7.296], pieces: 'og-flur', lp: [6.0, 4.45] },
    { id: 'gastezimmer', name: 'Gästezimmer', r: [8.596, 3.926, 12.696, 7.296], climate: 'climate.organisation_proxon_kind_1' }
  ]}
];

// Innentüren (Türblatt weiß, offen 90°): Scharnierpunkt [x,z] an der Raumseite, Richtung des offenen Blatts
export const DOORS = [
  { f: 'og', hinge: [4.80, 3.716], dir: [0, -1], w: 0.80 },   // Büro (Kind 2), Anschlag rechts, öffnet in den Raum
  { f: 'og', hinge: [7.19, 3.716], dir: [0, -1], w: 0.80 },   // Schlafzimmer (Eltern), Anschlag links
  { f: 'og', hinge: [3.691, 4.15], dir: [-1, 0], w: 0.80 },   // Bad, öffnet ins Bad
  { f: 'og', hinge: [8.596, 4.10], dir: [1, 0], w: 0.80 }     // Gästezimmer (Kind 1)
];

// Innenwände: [x0,z0,x1,z1, Dicke, Etage, Türöffnungen [von,bis] entlang der Wand]
export const INNER = [
  [0.346, 4.421, 4.346, 4.421, 0.15, 'eg', []],
  [4.421, 1.8, 4.421, 4.346, 0.15, 'eg', []],
  [4.421, 4.346, 4.421, 7.296, 0.15, 'eg', [[0.244, 1.139]]],
  // Wand Essen/Diele: zur Terrasse versetzt (Diele breiter für den Aufzug), Durchgang 2,01 m türhoch
  [4.346, 3.811, 8.846, 3.811, 0.15, 'eg', [[1.154, 3.164]]],
  [8.771, 3.736, 8.771, 4.496, 0.15, 'eg', []],
  [8.696, 4.421, 12.696, 4.421, 0.15, 'eg', []],
  [10.121, 4.496, 10.121, 7.296, 0.15, 'eg', [[1.0, 1.9]]],
  // Flurwand OG: Tür Büro (Kind 2) x 3,99–4,83, Tür Schlafzimmer (Eltern) x 7,16–8,03 lt. BMP-Plan DG
  [0.346, 3.821, 12.696, 3.821, 0.21, 'og', [[3.64, 4.49], [6.814, 7.684]]],
  [5.021, 0.346, 5.021, 3.716, 0.15, 'og', []],
  [7.186, 0.346, 7.186, 1.87, 0.13, 'og', []],               // halbe Wand im Schlafzimmer (Ankleide dahinter)
  [3.766, 3.926, 3.766, 5.275, 0.15, 'og', [[0.2, 1.1]]],
  [3.691, 5.2, 4.496, 5.2, 0.15, 'og', []],                 // Bad springt hinter der Tür bis über die HAR-Wand
  [4.421, 5.125, 4.421, 7.296, 0.15, 'og', []],
  [8.521, 3.926, 8.521, 7.296, 0.15, 'og', [[0.15, 1.05]]]
];

// Treppe (18 Steigungen 18,2/25, Viertelwendelung unten links) und Aufzug LIFTON TRIO (Aussparung 1,45 x 1,20 m)
export const STAIR = {
  xBottom: 8.312, going: 0.25, straight: 11,          // gerader Lauf entlang der Eingangswand, steigt Richtung Carport
  z0: 6.152, z1: 7.296, x0: 4.496, xc: 5.562,         // Laufbreite 1,144 m, oberer Lauf 1,066 m breit
  winders: [22.5, 45, 67.5, 90], topRun: 2            // Wendelstufen in der Ecke, danach 2 Stufen Richtung Terrasse
};
export const LIFT = {
  // LIFTON TRIO 3 m, Galerieanbau, verkürzte Version mit Unterfahrt und Automatiktür (nach Einbauvorgaben des Herstellers)
  shaft: [5.562, 4.952, 7.012, 6.152],                // Luftraum (erforderlich 1380 x 1170 mm)
  depth: 1.336, width: 1.087,                         // Außenmaß Gesamttiefe 133,6 / Gesamtbreite 108,7 cm, Einstieg Richtung Diele (+x)
  railSpan: 1.04, railTop: 2.31,                      // Schienenabstand, obere Schienenaufnahme über OKFF OG
  cabH: 2.25, gateW: 0.95                             // Kabinenhöhe (verkürzt), Galerietür DIN links
};
// Deckenöffnung im DG (Treppe + Luftraum), Polygon in Grundriss-Koordinaten
export const DG_HOLE = [[4.496, 7.296], [8.446, 7.296], [8.446, 6.152], [7.012, 6.152], [7.012, 4.952], [5.562, 4.952], [5.562, 5.652], [4.496, 5.652]];
export const OG_FLUR_PIECES = [[3.841, 3.926, 8.446, 4.952], [3.841, 4.952, 5.562, 5.125], [4.496, 5.125, 5.562, 5.652], [7.012, 4.952, 8.446, 6.152]];

// Bodengleiche Duschen (Wedi Fundo, gefliest) mit Glasabtrennung Espira, Klarglas, Profil alu-silber matt, 2,00 m hoch
export const SHOWERS = [
  { f: 'eg', r: [11.5, 6.1, 12.696, 7.296], glass: ['x0', 'z0'], walls: ['x1', 'z1'] },
  { f: 'og', r: [2.73, 5.36, 4.346, 6.9], glass: [], walls: ['x1', 'z1'] }   // offene Dusche, kein Glas
];

// Öffnungen in den Außenwänden. side: se (Terrasse), nw (Eingang), ne (Carport-Giebel), sw (Straßengiebel)
// a = Lage entlang der Wand in Grundriss-Koordinaten (x bei se/nw, z bei ne/sw), y = Höhe
export const OPENINGS = [
  { side: 'se', a: [1.546, 4.171], y: [0.405, 2.22], kind: 'fix', room: 'wohnzimmer_2', covers: ['cover.rollladen_wohnzimmer_rechts'] },
  { side: 'se', a: [7.496, 11.496], y: [0, 2.30], kind: 'hsa', room: 'kuche_2', covers: ['cover.rollladen_kuche_links', 'cover.rollladen_kuche_mitte'] },
  { side: 'nw', a: [8.346, 9.846], y: [0, 2.30], kind: 'door', room: 'flur', side_a: [8.346, 8.846] },
  { side: 'ne', a: [0.946, 2.946], y: [1.63, 2.32], kind: 'ober2', room: 'wohnzimmer_2', covers: ['cover.rollladen_wohnzimmer_links'] },
  { side: 'ne', a: [4.696, 5.821], y: [0, 2.30], kind: 'tgs', room: 'technik', covers: ['cover.rollladen_technik'] },
  { side: 'sw', a: [0.946, 2.946], y: [0.785, 2.225], kind: 'kaempfer2', room: 'kuche_2', covers: ['cover.rollladen_kuche_rechts'] },
  { side: 'sw', a: [4.696, 5.821], y: [1.55, 2.23], kind: 'win', room: 'gastebad', covers: ['cover.rollladen_gastebad'] },
  // Dachgeschoss
  { side: 'se', a: [1.546, 2.671], y: [4.15, 4.83], kind: 'win', room: 'kuche', covers: ['cover.rollladen_buro_rechts'] },
  { side: 'se', a: [5.959, 7.084], y: [4.15, 4.83], kind: 'win', room: 'schlafzimmer', covers: ['cover.rollladen_schlafzimmer_links'] },
  { side: 'se', a: [10.371, 11.496], y: [4.15, 4.83], kind: 'win', room: 'schlafzimmer', covers: ['cover.rollladen_schlafzimmer_mitte'] },
  { side: 'nw', a: [1.096, 2.221], y: [4.15, 4.83], kind: 'win', room: 'badezimmer', covers: ['cover.rollladen_badezimmer_links'] },
  { side: 'nw', a: [5.521, 7.521], y: [4.15, 4.83], kind: 'win', room: 'flur_og', covers: ['cover.rollladen_flur_og'] },
  { side: 'nw', a: [10.821, 11.946], y: [4.15, 4.83], kind: 'win', room: 'gastezimmer', covers: ['cover.rollladen_gastezimmer_rechts'] },
  { side: 'ne', a: [1.946, 2.946], y: [3.87, 5.29], kind: 'win', room: 'kuche', covers: ['cover.rollladen_buro_links'] },
  { side: 'ne', a: [4.696, 5.696], y: [3.87, 5.29], kind: 'win', room: 'badezimmer', covers: ['cover.rollladen_badezimmer_rechts'] },
  { side: 'sw', a: [1.821, 2.946], y: [3.32, 5.62], kind: 'kaempfer1', room: 'schlafzimmer', covers: ['cover.rollladen_schlafzimmer_rechts'] },
  { side: 'sw', a: [4.696, 5.821], y: [3.32, 5.62], kind: 'kaempfer1', room: 'gastezimmer', covers: ['cover.rollladen_gastezimmer_links'] }
];

// Küche: Unterschränke unter dem Fenster am Straßengiebel (L), Hochschrankwand zur Diele, Insel mit Spüle und Kochfeld
const KF = '#d3c09c', KO = '#c89c63', KB = '#151617';
const KITCHEN = [
  ['eg', 12.096, 0.396, 12.696, 4.346, 0.87, KF], ['eg', 12.066, 0.396, 12.696, 4.346, 0.04, KO, 0.87],
  ['eg', 11.446, 3.746, 12.096, 4.346, 0.87, KF], ['eg', 11.446, 3.716, 12.096, 4.346, 0.04, KO, 0.87],
  ['eg', 12.676, 0.396, 12.696, 0.946, 0.6, KO, 0.91], ['eg', 12.676, 2.946, 12.696, 4.346, 0.6, KO, 0.91],
  ['eg', 11.446, 4.326, 12.676, 4.346, 0.6, KO, 0.91],
  ['eg', 11.446, 3.996, 12.696, 4.346, 0.75, KF, 1.45],
  ['eg', 8.896, 3.746, 10.046, 4.346, 2.25, KF], ['eg', 10.246, 3.746, 11.446, 4.346, 2.25, KF],
  ['eg', 10.046, 3.85, 10.246, 4.346, 2.25, KO], ['eg', 8.846, 3.746, 8.896, 4.346, 2.25, KF],
  ['eg', 10.896, 3.736, 11.396, 3.746, 0.6, KB, 0.85],
  ['eg', 8.88, 1.38, 10.84, 2.51, 0.87, KF], ['eg', 8.846, 1.346, 10.878, 2.546, 0.04, KO, 0.87],
  ['eg', 9.68, 1.42, 10.62, 1.88, 0.006, KB, 0.91], ['eg', 9.46, 2.0, 10.26, 2.5, 0.006, KB, 0.91],
  ['eg', 10.04, 1.37, 10.07, 1.40, 0.32, KB, 0.91]
];

// Möbel: [Etage, x0, z0, x1, z1, Höhe, Farbe, y0]
export const FURN = [
  ['eg', 0.8, 3.25, 3.0, 4.1, 0.45, '#6b7078'], ['eg', 0.8, 3.85, 3.0, 4.15, 0.85, '#6b7078'],
  ['eg', 2.7, 0.9, 3.5, 1.7, 0.45, '#8c8f94'], ['eg', 1.4, 1.9, 2.4, 2.7, 0.4, '#a07c5a'],
  // Sitzfenster: umlaufender Eichenrahmen (4 cm), 50 cm tief ab Fenster
  ['eg', 1.506, 0.18, 4.211, 0.68, 0.04, '#c89c63', 0.365], ['eg', 1.506, 0.18, 4.211, 0.68, 0.04, '#c89c63', 2.22],
  ['eg', 1.506, 0.18, 1.546, 0.68, 1.815, '#c89c63', 0.405], ['eg', 4.171, 0.18, 4.211, 0.68, 1.815, '#c89c63', 0.405],
  ['eg', 1.75, 0.25, 2.35, 0.65, 0.12, '#e8e2d6', 0.405],                           // Sitzkissen
  ['eg', 5.6, 1.6, 7.6, 2.6, 0.04, '#a07c5a', 0.71],
  ['eg', 5.65, 1.65, 5.75, 2.55, 0.71, '#3a3a3a'], ['eg', 7.45, 1.65, 7.55, 2.55, 0.71, '#3a3a3a'],
  ['eg', 5.9, 1.15, 6.35, 1.55, 0.46, '#2f3236'], ['eg', 6.85, 1.15, 7.3, 1.55, 0.46, '#2f3236'],
  ['eg', 5.9, 2.65, 6.35, 3.05, 0.46, '#2f3236'], ['eg', 6.85, 2.65, 7.3, 3.05, 0.46, '#2f3236'],
  // Küche nach Küchenplan: Fronten sandbeige, Arbeitsplatte Eiche
  ...KITCHEN,
  ['eg', 0.5, 6.55, 2.2, 7.25, 1.9, '#e9e9e6'], ['eg', 2.5, 6.6, 3.1, 7.25, 0.85, '#f4f4f4'],
  ['eg', 11.0, 6.85, 11.4, 7.25, 0.42, '#ffffff'], ['eg', 10.35, 4.55, 11.0, 5.0, 0.85, '#ffffff'],
  ['eg', 4.2, 3.0, 4.346, 4.1, 0.5, '#2b2b2b', 0.4],
  // Schlafzimmer: Bett rechts der halben Wand, zwei Nachttische; hinter der halben Wand noch nichts
  ['og', 7.85, 0.5, 9.85, 2.6, 0.5, '#d8d4cc'], ['og', 7.85, 0.42, 9.85, 0.6, 0.95, '#8a7a68'],
  ['og', 7.36, 0.5, 7.76, 0.9, 0.45, '#a07c5a'], ['og', 9.9, 0.5, 10.3, 0.9, 0.45, '#a07c5a'],
  ['og', 10.4, 3.05, 12.6, 3.716, 2.0, '#efeeea'],
  ['og', 0.6, 0.6, 2.0, 1.3, 0.75, '#a07c5a'], ['og', 2.6, 2.4, 4.6, 3.5, 0.45, '#c9ccd2'],
  /* Gästezimmer: noch kein Bett */ ['og', 11.2, 6.6, 12.5, 7.2, 0.75, '#a07c5a'],
  ['og', 2.73, 6.9, 4.346, 7.296, 1.2, '#f3f1ec'],                                   // Installationswand hinter der Dusche
  ['og', 2.4, 6.2, 2.6, 7.296, 1.27, '#f3f1ec'], ['og', 1.95, 6.64, 2.4, 7.0, 0.36, '#ffffff', 0.04], // Vorwand + WC Subway 3.0
  ['og', 1.39, 6.16, 2.63, 6.28, 1.27, 'tile'],                                     // Sichtschutz WC (h=127 cm), gefliest
  ['og', 1.39, 5.76, 2.63, 6.16, 0.45, 'tile'],                                     // geflieste Bank davor, so breit wie der Sichtschutz
  ['og', 0.85, 3.926, 1.65, 4.4, 0.55, '#ffffff', 0.3]                              // Waschtisch O.Novo 60
];

// Lampen. pos = [x, Höhe über Etagenboden, z]; type: ceil, pendant, spot, strand, strip, lamp, wall
export const LAMPS = [
  { id: 'light.wohnzimmer_deckenlampe_wohnzimmer', f: 'eg', room: 'wohnzimmer_2', type: 'pendant', pos: [2.35, 2.45, 2.35], where: 'Wohnzimmer, Raummitte' },
  // Hue Festavia 8 m, liegt oben auf dem Eichenrahmen des Sitzfensters (indirektes Licht an die Decke), in drei Bahnen
  { id: 'light.festavia_string_lights_1', f: 'eg', room: 'wohnzimmer_2', type: 'chain', len: 8.0, pos: [2.86, 2.6, 0.45],
    path: [[1.56, 2.275, 0.62], [4.16, 2.275, 0.62], [4.16, 2.275, 0.44], [1.56, 2.275, 0.44], [1.56, 2.275, 0.26], [4.16, 2.275, 0.26]], where: 'Sitzfenster, oben auf dem Eichenrahmen (indirekt)' },
  { id: 'light.esszimmer_deckenlampe_esszimmer', f: 'eg', room: 'essbereich', type: 'pendant', pos: [6.6, 2.05, 2.1], where: 'Über dem Esstisch' },
  // Küchenspots nach Bemusterungsplan EG: L-förmig über den Arbeitsflächen (Fensterzeile + Hochschrankzeile)
  // Nummerierung (lt. Bewohner): 1 am Essbereich vor den Hochschränken … 6 an der Fensterzeile zur Terrasse
  ...[[9.40, 3.54, 'vor den Hochschränken, am Essbereich'], [10.40, 3.54, 'vor den Hochschränken, 3. von der Ecke'],
      [11.39, 3.54, 'vor den Hochschränken, 2. von der Ecke'], [12.36, 3.54, 'Ecke Fensterzeile/Hochschränke'],
      [12.36, 2.29, 'über der Arbeitsplatte am Fenster, Mitte'], [12.39, 1.0, 'über der Arbeitsplatte am Fenster, Terrassenseite']]
    .map(([x, z, w], k) => ({ id: `light.kuche_kuchenlicht_${k + 1}`, f: 'eg', room: 'kuche_2', type: 'spot', pos: [x, 2.95, z], where: `Küche, Spot ${w}` })),
  { id: 'light.color_temperature_light_2', f: 'eg', room: 'kuche_2', type: 'pendant', pos: [9.35, 1.95, 1.95], where: 'Kücheninsel, Pendel zur Essbereich-Seite' },
  { id: 'light.color_temperature_light_1', f: 'eg', room: 'kuche_2', type: 'pendant', pos: [10.35, 1.95, 1.95], where: 'Kücheninsel, Pendel zur Fenster-Seite' },
  { id: 'light.kuche_lightstripe_kuche', f: 'eg', room: 'kuche_2', type: 'strip', axis: 'x', pos: [10.15, 2.265, 4.05], len: 2.5, where: 'Oben auf den Hochschränken der Küche (indirekt)' },
  { id: 'light.flur_licht_diele', f: 'eg', room: 'flur', type: 'spot', pos: [6.64, 2.95, 4.43], where: 'Diele, Deckenauslass im Durchgang zum Essbereich (lt. BMP-Plan)' },
  { id: 'light.flur_licht_haustur', f: 'eg', room: 'flur', type: 'spot', pos: [9.26, 2.95, 5.66], where: 'Diele, Deckenauslass vor Haustür/Gästebad (lt. BMP-Plan)' },
  { id: 'light.gastebad_licht_gastebad_1', f: 'eg', room: 'gastebad', type: 'spot', pos: [11.15, 2.95, 5.9], where: 'Gästebad, Dreier-Deckenleuchte mittig, Spot links' },
  { id: 'light.gastebad_licht_gastebad_2', f: 'eg', room: 'gastebad', type: 'spot', pos: [11.45, 2.95, 5.9], where: 'Gästebad, Dreier-Deckenleuchte mittig, Spot Mitte' },
  { id: 'light.gastebad_licht_gastebad_3', f: 'eg', room: 'gastebad', type: 'spot', pos: [11.75, 2.95, 5.9], where: 'Gästebad, Dreier-Deckenleuchte mittig, Spot rechts' },
  { id: 'light.gastebad_spiegel', f: 'eg', room: 'gastebad', type: 'wall', pos: [10.67, 1.7, 4.53], where: 'Gästebad, Spiegel über dem Waschtisch' },
  // Treppen-Stufenleuchten (Shelly, switch.*), Wandeinbau 30 cm über der Stufe, Lage nach BMP-Plan EG
  // Annahme: Stufe 1 unten an der Haustür-Seite … Stufe 6 oben am Austritt
  ...[[7.86, 0.66, 7.28, [0, -1]], [7.12, 1.21, 7.28, [0, -1]], [6.36, 1.75, 7.28, [0, -1]], [5.59, 2.30, 7.28, [0, -1]],
      [4.51, 2.85, 6.81, [1, 0]], [4.51, 3.39, 5.79, [1, 0]]]
    .map(([x, y, z, n], k) => ({ id: `switch.treppe_stufe_${k + 1}`, f: 'eg', room: 'flur', type: 'step', pos: [x, y, z], n, where: `Treppe, Stufenleuchte ${k + 1} (${k < 4 ? 'Außenwand, gerader Lauf' : k === 4 ? 'Wand an der Wendelung' : 'Wand am oberen Lauf'})` })),
  { id: 'light.badezimmer_eingang_bad', f: 'og', room: 'badezimmer', type: 'spot', pos: [3.1, 2.3, 4.5], where: 'Bad OG, an der Tür' },
  { id: 'light.badezimmer_dusche', f: 'og', room: 'badezimmer', type: 'spot', pos: [3.55, 2.3, 6.1], where: 'Bad OG, über der Dusche' },
  { id: 'light.badezimmer_fenster_bad', f: 'og', room: 'badezimmer', type: 'spot', pos: [0.9, 2.0, 5.2], where: 'Bad OG, am Giebelfenster' },
  { id: 'light.badezimmer_toilette', f: 'og', room: 'badezimmer', type: 'spot', pos: [2.1, 2.1, 6.8], where: 'Bad OG, über dem WC' },
  { id: 'light.badezimmer_spiegel_og', f: 'og', room: 'badezimmer', type: 'wall', pos: [1.25, 1.75, 3.94], where: 'Bad OG, Spiegel' },
  { id: 'light.schlafzimmer_nachttischlicht', f: 'og', room: 'schlafzimmer', type: 'lamp', pos: [7.56, 0.65, 0.7], pos2: [10.1, 0.65, 0.7], where: 'Schlafzimmer, beide Nachttische' }
];

// Außenleuchten: je Auslass eine Lampe nach oben (Dach) und eine nach unten (Boden)
const OUT_X = { hinten: 1.2, mitte: 6.5, vorne: 11.9 };
export const OUTDOOR = [
  ['light.hue_essential_spot_1', 'se', 'vorne', 'up'], ['light.hue_essential_spot_6', 'se', 'vorne', 'down'],
  ['light.hue_essential_spot_3', 'se', 'mitte', 'up'], ['light.hue_essential_spot_4', 'se', 'mitte', 'down'],
  ['light.hue_essential_spot_2', 'se', 'hinten', 'up'], ['light.hue_essential_spot_5', 'se', 'hinten', 'down'],
  ['light.einfahrt_einfahrt_vorne_dach', 'nw', 'vorne', 'up'], ['light.einfahrt_einfahrt_vorne_boden', 'nw', 'vorne', 'down'],
  ['light.einfahrt_einfahrt_mitte_dach', 'nw', 'mitte', 'up'], ['light.einfahrt_einfahrt_mitte_boden', 'nw', 'mitte', 'down'],
  ['light.einfahrt_einfahrt_hinten_dach', 'nw', 'hinten', 'up'], ['light.einfahrt_einfahrt_hinten_boden', 'nw', 'hinten', 'down']
].map(([id, side, slot, dir]) => ({ id, side, slot, dir, x: OUT_X[slot], y: 2.45,
  where: `${side === 'se' ? 'Terrassenseite (Ost)' : 'Einfahrtseite (West)'}, ${slot}, nach ${dir === 'up' ? 'oben' : 'unten'}` }));

export const TV = 'media_player.tv_samsung';

// Grundstück nach Pflasterplan (gleiche Koordinaten wie das Haus)
export const SITE = {
  plot: [-11.51, -9.3, 23.04, 12.642],
  einfahrt: [0, 7.942, 23.04, 11.942],
  hof: [-5.51, 5.442, 0, 11.942],
  rangier: [-5.51, 4.442, -4.51, 5.442],
  carport: [-11.51, 5.442, -5.51, 11.942],
  fahrrad: [-11.51, 2.942, -5.51, 5.442],
  hecke: [-11.51, 11.942, 23.04, 12.642],
  terrasse: [6.5, -3.0, 12.5, 0],
  carportTop: 2.45
};
