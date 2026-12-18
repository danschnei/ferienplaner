import { ActivityOption, Destination, DestinationTheme } from '../types';

export const THEME_LABELS: Record<DestinationTheme, string> = {
  roadtrip: 'Autoreisen & Roadtrips',
  adventure: 'Erlebnis & Abenteuer',
  'hidden-gem': 'Hidden Gems',
  nature: 'Natur & Berge',
  culture: 'Städte & Kultur',
  beach: 'Strand & Inseln',
  wildlife: 'Safari & Wildlife',
};

const HIDDEN_GEM_IDS = new Set([
  'georgien',
  'balkan',
  'azoren',
  'oman',
  'slowenien-soca',
  'faeroeer',
  'kirgisistan',
  'piemont-ligurien',
  'jordanien',
]);

const BEACH_IDS = new Set([
  'thailand',
  'mexiko',
  'griechenland-kykladen',
  'kroatien',
  'bali-indonesien',
  'sri-lanka',
  'costa-rica',
  'tansania-sansibar',
  'malediven',
  'australien',
  'italien-amalfi',
  'piemont-ligurien',
]);

const WILDLIFE_IDS = new Set([
  'botswana',
  'namibia',
  'suedafrika',
  'tansania-sansibar',
  'costa-rica',
  'kanada-westen',
  'azoren',
  'australien',
]);

const ADVENTURE_IDS = new Set([
  'island',
  'botswana',
  'namibia',
  'oman',
  'finnland-lappland',
  'neuseeland',
  'argentinien',
  'peru',
  'chile',
  'jordanien',
  'marokko',
  'vietnam',
  'slowenien-soca',
  'faeroeer',
  'kirgisistan',
  'costa-rica',
  'norwegen-lofoten',
]);

const CULTURE_IDS = new Set([
  'japan',
  'china',
  'suedkorea',
  'italien-amalfi',
  'spanien-andalusien',
  'tuerkei-kappadokien',
  'georgien',
  'marokko',
  'jordanien',
  'vietnam',
  'kolumbien',
  'mexiko',
  'peru',
  'piemont-ligurien',
  'irland',
]);

export function getDestinationThemes(dest: Destination): DestinationTheme[] {
  const set = new Set<DestinationTheme>(dest.themes ?? []);
  if (dest.isRoadtrip || dest.reachableByCarFromCH) set.add('roadtrip');
  if (HIDDEN_GEM_IDS.has(dest.id)) set.add('hidden-gem');
  if (BEACH_IDS.has(dest.id)) set.add('beach');
  if (WILDLIFE_IDS.has(dest.id)) set.add('wildlife');
  if (ADVENTURE_IDS.has(dest.id)) set.add('adventure');
  if (CULTURE_IDS.has(dest.id)) set.add('culture');
  // Most destinations in our curated list have strong nature appeal unless pure beach
  if (dest.id !== 'malediven') set.add('nature');
  return Array.from(set);
}

/**
 * Curated, destination-specific activity modules with recommended days,
 * per-person extra CHF costs, and real map coordinates.
 */
export const DESTINATION_ACTIVITIES: Record<string, ActivityOption[]> = {
  balkan: [
    { id: 'balk-kotor', title: 'Bucht von Kotor & Altstadt', description: 'Mittelalterliche Gassen, Festungs-Aufstieg & Fjord-Bootstour', category: 'culture', recommendedDays: 1.5, extraCostChf: 45, lat: 42.4247, lng: 18.7712 },
    { id: 'balk-durmitor', title: 'Durmitor-Nationalpark & Wandern', description: 'Schwarzer See, Bobotov Kuk & Panoramastrassen', category: 'nature', recommendedDays: 2, extraCostChf: 30, lat: 43.1545, lng: 19.1233 },
    { id: 'balk-tara', title: 'Tara-Schlucht Rafting & Zipline', description: 'Tiefster Canyon Europas mit Wildwasser-Tour', category: 'adventure', recommendedDays: 1, extraCostChf: 85, lat: 43.1506, lng: 19.2951 },
    { id: 'balk-theth', title: 'Albanische Alpen (Theth – Valbona)', description: 'Legendäre Passwanderung durch urige Bergdörfer', category: 'nature', recommendedDays: 2.5, extraCostChf: 40, lat: 42.3958, lng: 19.7745 },
    { id: 'balk-riviera', title: 'Albanische Riviera & Ksamil', description: 'Türkise Buchten, Strandtage & frischer Fisch', category: 'beach', recommendedDays: 2, extraCostChf: 35, lat: 39.7798, lng: 20.0044 },
  ],
  georgien: [
    { id: 'geo-tiflis', title: 'Tiflis Altstadt & Schwefelbäder', description: 'Seilbahn, Narikala-Festung, Cafés & traditionelle Bäder', category: 'culture', recommendedDays: 2, extraCostChf: 55, lat: 41.6938, lng: 44.8015 },
    { id: 'geo-kazbegi', title: 'Heerstrasse & Kazbegi (Gergeti)', description: 'Hochgebirgs-Roadtrip, Dreifaltigkeitskirche & Gletscher-Wanderung', category: 'nature', recommendedDays: 2, extraCostChf: 60, lat: 42.6626, lng: 44.6204 },
    { id: 'geo-kachetien', title: 'Weinregion Kachetien & Signagi', description: 'Qvevri-Weindegustation, Klöster & georgisches Supra-Festmahl', category: 'food', recommendedDays: 1.5, extraCostChf: 75, lat: 41.6186, lng: 45.9219 },
    { id: 'geo-svanetien', title: 'Svanetien & Ushguli (Wehrtürme)', description: 'Abgelegenes Bergtal mit mittelalterlichen Wehrtürmen & 5000ern', category: 'adventure', recommendedDays: 3, extraCostChf: 90, lat: 42.9194, lng: 43.0161 },
    { id: 'geo-batumi', title: 'Schwarzes Meer & Batumi', description: 'Küstenpromenade, Botanischer Garten & entspannter Abschluss', category: 'beach', recommendedDays: 1.5, extraCostChf: 30, lat: 41.6168, lng: 41.6367 },
  ],
  'scottish-highlands': [
    { id: 'sco-edi', title: 'Edinburgh Altstadt & Arthur’s Seat', description: 'Royal Mile, Edinburgh Castle, Pubs & Vulkanhügel-Aussicht', category: 'culture', recommendedDays: 1.5, extraCostChf: 55, lat: 55.9533, lng: -3.1883 },
    { id: 'sco-glencoe', title: 'Glencoe Tal & Ben Nevis Region', description: 'Spektakuläre Highland-Pässe, Three Sisters & Tageswanderungen', category: 'nature', recommendedDays: 1.5, extraCostChf: 25, lat: 56.6826, lng: -5.1023 },
    { id: 'sco-skye', title: 'Isle of Skye (Quiraing & Storr)', description: 'Old Man of Storr, Fairy Pools, Neist Point & dramatische Klippen', category: 'roadtrip', recommendedDays: 2.5, extraCostChf: 45, lat: 57.5359, lng: -6.2263 },
    { id: 'sco-whisky', title: 'Speyside Whisky-Destillerien', description: 'Führungen & Tastings in legendären Single-Malt-Brennereien', category: 'food', recommendedDays: 1, extraCostChf: 85, lat: 57.4847, lng: -3.2268 },
    { id: 'sco-nc500', title: 'North Coast 500 Abschnitt', description: 'Wilde Nordküste, einsame Sandstrände & historische Castles', category: 'roadtrip', recommendedDays: 2.5, extraCostChf: 40, lat: 58.5672, lng: -4.7458 },
  ],
  'finnland-lappland': [
    { id: 'fin-aurora', title: 'Polarlicht-Jagd & Glas-Iglu / Hütte', description: 'Geführte Aurora-Tour abseits von Lichtverschmutzung', category: 'nature', recommendedDays: 1.5, extraCostChf: 150, lat: 67.804, lng: 24.808 },
    { id: 'fin-husky', title: 'Husky-Schlittenfahrt & Rentierfarm', description: 'Selbst ein Hundegespann durch tiefverschneite Wälder lenken', category: 'adventure', recommendedDays: 1, extraCostChf: 210, lat: 66.5436, lng: 25.8472 },
    { id: 'fin-snowmobile', title: 'Schneemobil-Safari durch die Wildnis', description: 'Geführte Tour über zugefrorene Seen & Fjells', category: 'adventure', recommendedDays: 1, extraCostChf: 175, lat: 67.8045, lng: 24.825 },
    { id: 'fin-sauna', title: 'Finnische Holzsauna & Eisbaden', description: 'Entspannung am gefrorenen See mit traditioneller Rauchsauna', category: 'food', recommendedDays: 1, extraCostChf: 65, lat: 68.906, lng: 27.0275 },
    { id: 'fin-snowshoe', title: 'Schneeschuh-Wanderung Nationalpark', description: 'Stille arktische Wälder im Pallas-Yllästunturi oder Riisitunturi', category: 'nature', recommendedDays: 1.5, extraCostChf: 55, lat: 66.2269, lng: 28.5376 },
  ],
  island: [
    { id: 'isl-golden', title: 'Reykjavík & Golden Circle', description: 'Þingvellir, Geysir, Gullfoss & lebendige Hauptstadt', category: 'culture', recommendedDays: 2, extraCostChf: 60, lat: 64.1466, lng: -21.9426 },
    { id: 'isl-south', title: 'Südküste & Gletscherlagune Jökulsárlón', description: 'Skógafoss, Reynisfjara, Diamond Beach & Gletscherwanderung', category: 'nature', recommendedDays: 2.5, extraCostChf: 140, lat: 64.0784, lng: -16.2306 },
    { id: 'isl-north', title: 'Nordisland, Mývatn & Whale Watching', description: 'Vulkanfelder, Dettifoss & Buckelwale ab Húsavík', category: 'wildlife', recommendedDays: 2.5, extraCostChf: 125, lat: 65.6039, lng: -16.9961 },
    { id: 'isl-snaefells', title: 'Snæfellsnes Halbinsel („Island en miniature“)', description: 'Kirkjufell, Basaltklippen, Robben & Lavafelder', category: 'roadtrip', recommendedDays: 1.5, extraCostChf: 30, lat: 64.9242, lng: -23.3069 },
    { id: 'isl-highland', title: 'Hochland 4x4 (Landmannalaugar)', description: 'Bunte Rhyolithberge, Flussdurchfahrten & Traum-Trekkings', category: 'adventure', recommendedDays: 2, extraCostChf: 95, lat: 63.9908, lng: -19.0613 },
    { id: 'isl-hotspring', title: 'Sky Lagoon / Geothermale Hot Springs', description: 'Warmes Vulkanwasser mit Blick auf den Atlantik', category: 'beach', recommendedDays: 0.5, extraCostChf: 95, lat: 64.1174, lng: -21.946 },
  ],
  thailand: [
    { id: 'tha-bkk', title: 'Bangkok Tempel, Märkte & Rooftops', description: 'Grand Palace, Chinatown Streetfood, Klong-Bootstour & Skybars', category: 'culture', recommendedDays: 3, extraCostChf: 80, lat: 13.7563, lng: 100.5018 },
    { id: 'tha-chiangmai', title: 'Chiang Mai, Tempel & Kochkurs', description: 'Bergtempel, Nachtmärkte, Thai-Kochkurs & ethisches Elefanten-Sanctuary', category: 'food', recommendedDays: 3.5, extraCostChf: 120, lat: 18.7883, lng: 98.9853 },
    { id: 'tha-khaosok', title: 'Khao Sok Regenwald & schwimmende Bungalows', description: 'Übernachten auf dem Cheow-Lan-Stausee, Kajak & Dschungel', category: 'nature', recommendedDays: 2.5, extraCostChf: 145, lat: 8.9154, lng: 98.529 },
    { id: 'tha-islands', title: 'Inselhopping Andamanensee (Krabi / Koh Lanta)', description: 'Longtail-Boote, Kalksteinfelsen, Schnorcheln & Sonnenuntergänge', category: 'beach', recommendedDays: 4.5, extraCostChf: 110, lat: 7.6147, lng: 99.0366 },
    { id: 'tha-dive', title: 'Tauchen / Schnorcheln Similan oder Koh Tao', description: 'Korallenriffe, Schildkröten & kristallklares Wasser', category: 'adventure', recommendedDays: 2.5, extraCostChf: 165, lat: 10.0956, lng: 99.8404 },
  ],
  mexiko: [
    { id: 'mex-cdmx', title: 'Mexiko-Stadt & Teotihuacán', description: 'Pyramiden, Frida-Kahlo-Museum, Tacos & pulsierende Viertel', category: 'culture', recommendedDays: 3.5, extraCostChf: 95, lat: 19.4326, lng: -99.1332 },
    { id: 'mex-maya', title: 'Maya-Ruinen & Cenoten (Valladolid)', description: 'Chichén Itzá, Uxmal & Schwimmen in kristallklaren Kalksteinhöhlen', category: 'culture', recommendedDays: 3, extraCostChf: 110, lat: 20.6843, lng: -88.5678 },
    { id: 'mex-bacalar', title: 'Lagune von Bacalar („7 Farben“)', description: 'Segeltour, Kajak & entspannte Stege im Süsswasser-Paradies', category: 'beach', recommendedDays: 2.5, extraCostChf: 85, lat: 18.6783, lng: -88.3924 },
    { id: 'mex-holbox', title: 'Karibik-Insel Holbox / Cozumel', description: 'Autofreie Sandstrassen, Biolumineszenz & Schnorcheln', category: 'beach', recommendedDays: 3, extraCostChf: 90, lat: 21.5234, lng: -87.3797 },
    { id: 'mex-oaxaca', title: 'Oaxaca Kulinarik, Mezcal & Pazifik', description: 'Weltberühmte Küche, Hierve el Agua & Surfstrände', category: 'food', recommendedDays: 4, extraCostChf: 115, lat: 17.0732, lng: -96.7266 },
  ],
  'usa-region': [
    { id: 'usa-vegas', title: 'Las Vegas & Valley of Fire', description: 'Startpunkt für den Südwesten, Shows & rote Felsen direkt vor der Tür', category: 'culture', recommendedDays: 1.5, extraCostChf: 95, lat: 36.1699, lng: -115.1398 },
    { id: 'usa-utah', title: 'Zion & Bryce Canyon Nationalparks', description: 'Angels Landing / The Narrows & Hoodoo-Amphitheater', category: 'nature', recommendedDays: 3.5, extraCostChf: 95, lat: 37.2982, lng: -113.0263 },
    { id: 'usa-canyon', title: 'Grand Canyon, Page & Monument Valley', description: 'Antelope Canyon, Horseshoe Bend & legendäre Western-Kulisse', category: 'roadtrip', recommendedDays: 3, extraCostChf: 145, lat: 36.1069, lng: -112.1129 },
    { id: 'usa-cal', title: 'Highway 1, San Francisco & Yosemite', description: 'Golden Gate, Pazifikküste & Granitwände in Kalifornien', category: 'roadtrip', recommendedDays: 4.5, extraCostChf: 130, lat: 37.8651, lng: -119.5383 },
    { id: 'usa-nyc', title: 'New York City & Ostküsten-Flair', description: 'Skyline, Central Park, Broadway & kulinarische Viertel', category: 'culture', recommendedDays: 4, extraCostChf: 190, lat: 40.7128, lng: -74.006 },
  ],
  botswana: [
    { id: 'bot-okavango', title: 'Okavango Delta (Mokoro & Scenic Flight)', description: 'Einbaum-Fahrt durch die Wasserkanäle & Rundflug im Kleinflugzeug', category: 'wildlife', recommendedDays: 3, extraCostChf: 360, lat: -19.2833, lng: 22.9167 },
    { id: 'bot-moremi', title: 'Moremi & Savuti 4x4 Game Drives', description: 'Löwen, Leoparden, Wildhunde & Übernachten mitten im Busch', category: 'wildlife', recommendedDays: 4.5, extraCostChf: 240, lat: -19.35, lng: 23.6667 },
    { id: 'bot-chobe', title: 'Chobe Nationalpark & Fluss-Safari', description: 'Riesige Elefantenherden & Sonnenuntergangs-Bootstour', category: 'wildlife', recommendedDays: 2.5, extraCostChf: 155, lat: -17.8167, lng: 25.15 },
    { id: 'bot-makgadikgadi', title: 'Makgadikgadi Salzpfannen & Erdmännchen', description: 'Endloser Horizont, Baobabs & Sternenhimmel in der Wüste', category: 'adventure', recommendedDays: 2, extraCostChf: 130, lat: -20.7167, lng: 25.6667 },
    { id: 'bot-vicfalls', title: 'Abstecher Victoria Falls (Simbabwe/Sambia)', description: 'Einer der mächtigsten Wasserfälle der Welt als Finale', category: 'nature', recommendedDays: 1.5, extraCostChf: 165, lat: -17.9243, lng: 25.8572 },
  ],
  china: [
    { id: 'chn-peking', title: 'Peking & Grosse Mauer', description: 'Verbotene Stadt, Hutongs, Peking-Ente & Wanderung auf der Mauer', category: 'culture', recommendedDays: 3.5, extraCostChf: 130, lat: 39.9042, lng: 116.4074 },
    { id: 'chn-xian', title: 'Xi’an & Terrakotta-Armee', description: 'Antike Stadtmauer, Muslimisches Viertel & Weltwunder', category: 'culture', recommendedDays: 2, extraCostChf: 85, lat: 34.3416, lng: 108.9398 },
    { id: 'chn-chengdu', title: 'Chengdu Pandas & Sichuan-Küche', description: 'Grosse Pandas, Teehäuser & feuriger Hotpot', category: 'wildlife', recommendedDays: 2.5, extraCostChf: 90, lat: 30.5728, lng: 104.0668 },
    { id: 'chn-zhangjiajie', title: 'Zhangjiajie „Avatar-Berge“ & Glasbrücke', description: 'Surreale Sandsteinpfeiler, Seilbahnen & Tianmen Mountain', category: 'nature', recommendedDays: 3, extraCostChf: 155, lat: 29.1171, lng: 110.4792 },
    { id: 'chn-guilin', title: 'Guilin & Yangshuo Karstlandschaft', description: 'Bambusfloss auf dem Li-Fluss, E-Scooter zwischen Reisfeldern', category: 'nature', recommendedDays: 3, extraCostChf: 95, lat: 24.7784, lng: 110.4966 },
    { id: 'chn-shanghai', title: 'Shanghai Skyline & Moderne', description: 'The Bund, Pudong Wolkenkratzer, French Concession & Hochgeschwindigkeitszug', category: 'culture', recommendedDays: 3, extraCostChf: 105, lat: 31.2304, lng: 121.4737 },
  ],
  argentinien: [
    { id: 'arg-ba', title: 'Buenos Aires, Tango & Steaks', description: 'Palermo, La Boca, San Telmo Markt & Asado-Abend', category: 'culture', recommendedDays: 3.5, extraCostChf: 120, lat: -34.6037, lng: -58.3816 },
    { id: 'arg-iguazu', title: 'Iguazú-Wasserfälle (AR & BR Seite)', description: 'Gigantische Wasserfälle mitten im subtropischen Dschungel', category: 'nature', recommendedDays: 2.5, extraCostChf: 145, lat: -25.6953, lng: -54.4367 },
    { id: 'arg-patagonia', title: 'Patagonien: El Calafate & El Chaltén', description: 'Perito-Moreno-Gletscher & Weltklasse-Trekkings am Fitz Roy', category: 'nature', recommendedDays: 6, extraCostChf: 210, lat: -49.3315, lng: -72.8863 },
    { id: 'arg-bariloche', title: 'Seenplatte Bariloche & Ruta 40', description: 'Die „Schweiz Südamerikas“, Bergseen & Schokolade', category: 'roadtrip', recommendedDays: 4, extraCostChf: 110, lat: -41.1335, lng: -71.3103 },
    { id: 'arg-mendoza', title: 'Weinregion Mendoza & Anden', description: 'Malbec-Bodegas per Fahrrad & Blick auf den Aconcagua', category: 'food', recommendedDays: 3, extraCostChf: 135, lat: -32.8895, lng: -68.8458 },
    { id: 'arg-ushuaia', title: 'Feuerland & Ushuaia („Ende der Welt“)', description: 'Beagle-Kanal, Pinguine & Tierra-del-Fuego-Nationalpark', category: 'adventure', recommendedDays: 3, extraCostChf: 190, lat: -54.8019, lng: -68.303 },
  ],
  'kanada-westen': [
    { id: 'can-banff', title: 'Banff, Lake Louise & Moraine Lake', description: 'Türkise Gletscherseen, Bergbahnen & legendäre Bergpanoramen', category: 'nature', recommendedDays: 4, extraCostChf: 150, lat: 51.1784, lng: -115.5708 },
    { id: 'can-jasper', title: 'Icefields Parkway & Jasper', description: 'Eine der schönsten Panoramastrassen der Welt & Athabasca-Gletscher', category: 'roadtrip', recommendedDays: 3.5, extraCostChf: 135, lat: 52.8737, lng: -118.0814 },
    { id: 'can-wells', title: 'Wells Gray & Whistler Outdoor-Action', description: 'Wasserfälle, Kanufahren, Bärenbeobachtung & Mountainbiken', category: 'adventure', recommendedDays: 3.5, extraCostChf: 140, lat: 50.1163, lng: -122.9574 },
    { id: 'can-vanisland', title: 'Vancouver Island (Tofino & Wale)', description: 'Urwald-Riesen, Surfer-Vibe, Orcas & Schwarzbären', category: 'wildlife', recommendedDays: 4.5, extraCostChf: 210, lat: 49.153, lng: -125.9066 },
    { id: 'can-vancouver', title: 'Vancouver Stadt, Stanley Park & Food', description: 'Fahrradtour am Meer, Granville Island & lebendige Metropole', category: 'culture', recommendedDays: 2.5, extraCostChf: 85, lat: 49.2827, lng: -123.1207 },
  ],
  neuseeland: [
    { id: 'nzl-north', title: 'Nordinsel: Tongariro Crossing & Rotorua', description: 'Vulkan-Tageswanderung, Geysire, Maori-Kultur & Hobbiton', category: 'nature', recommendedDays: 6, extraCostChf: 260, lat: -39.1328, lng: 175.6425 },
    { id: 'nzl-abel', title: 'Abel Tasman & Nordküste Südinsel', description: 'Goldene Strände, Küsten-Kajak & Weinregion Marlborough', category: 'beach', recommendedDays: 3.5, extraCostChf: 130, lat: -40.9167, lng: 173.0 },
    { id: 'nzl-west', title: 'Westküste, Gletscher & Wanaka', description: 'Pancake Rocks, Franz-Josef-Gletscher & Roy’s Peak Wanderung', category: 'roadtrip', recommendedDays: 4.5, extraCostChf: 185, lat: -44.7, lng: 169.1321 },
    { id: 'nzl-queenstown', title: 'Queenstown & Milford Sound Fjord', description: 'Fjord-Bootstour, Bergpanoramen & Adrenalin-Hauptstadt', category: 'adventure', recommendedDays: 4.5, extraCostChf: 265, lat: -45.0312, lng: 168.6626 },
    { id: 'nzl-mtcook', title: 'Aoraki / Mount Cook & Lake Tekapo', description: 'Hooker Valley Track & weltberühmtes Sternenschutzgebiet', category: 'nature', recommendedDays: 3, extraCostChf: 90, lat: -43.7347, lng: 170.0961 },
  ],
  japan: [
    { id: 'jpn-tokio', title: 'Tokio Metropole, Viertel & Streetfood', description: 'Shibuya, Shinjuku, Akihabara, TeamLab & Izakaya-Abende', category: 'culture', recommendedDays: 4, extraCostChf: 150, lat: 35.6762, lng: 139.6503 },
    { id: 'jpn-kyoto', title: 'Kyoto Tempel, Geishas & Nara', description: 'Fushimi Inari, Bambuswald, Teezeremonie & Hirsche in Nara', category: 'culture', recommendedDays: 4, extraCostChf: 120, lat: 35.0116, lng: 135.7681 },
    { id: 'jpn-alps', title: 'Japanische Alpen & Ryokan mit Onsen', description: 'Takayama, Kamikochi Wandern & Übernachtung im Thermal-Ryokan', category: 'nature', recommendedDays: 3, extraCostChf: 180, lat: 36.1461, lng: 137.2522 },
    { id: 'jpn-osaka', title: 'Osaka Food-Paradies & Hiroshima/Miyajima', description: 'Dotonbori Streetfood, schwimmendes Torii & Friedenspark', category: 'food', recommendedDays: 3, extraCostChf: 110, lat: 34.6937, lng: 135.5023 },
    { id: 'jpn-fuji', title: 'Mt. Fuji & Hakone Seenregion', description: 'Blick auf den Fuji, Bootsfahrt & Vulkantal Owakudani', category: 'nature', recommendedDays: 1.5, extraCostChf: 85, lat: 35.2324, lng: 139.1069 },
  ],
  namibia: [
    { id: 'nam-sossus', title: 'Sossusvlei & Deadvlei rote Dünen', description: 'Sonnenaufgang auf Big Daddy & surreale Wüstenlandschaft', category: 'nature', recommendedDays: 3, extraCostChf: 110, lat: -24.7274, lng: 15.3424 },
    { id: 'nam-etosha', title: 'Etosha Nationalpark Selbstfahrer-Safari', description: 'Nashörner, Elefanten & Löwen an beleuchteten Wasserlöchern', category: 'wildlife', recommendedDays: 4, extraCostChf: 135, lat: -18.8556, lng: 16.3293 },
    { id: 'nam-swakop', title: 'Swakopmund Küste & Robben-Kajak', description: 'Atlantik, Dünen-Sandboarding & Sandwich Harbour 4x4 Tour', category: 'adventure', recommendedDays: 2.5, extraCostChf: 180, lat: -22.6792, lng: 14.5272 },
    { id: 'nam-damara', title: 'Damaraland & Spitzkoppe Sternenhimmel', description: 'Wüstenelefanten, Felsgravuren & Wildcamp-Feeling unter Granitbögen', category: 'roadtrip', recommendedDays: 3, extraCostChf: 95, lat: -21.8253, lng: 15.1942 },
  ],
  oman: [
    { id: 'omn-muscat', title: 'Maskat Moschee, Souk & Küste', description: 'Sultan-Qabus-Moschee, Mutrah Souk & Schnorcheln Daymaniyat-Inseln', category: 'culture', recommendedDays: 2, extraCostChf: 115, lat: 23.588, lng: 58.3829 },
    { id: 'omn-wadis', title: 'Wadi Shab & Bimmah Sinkhole', description: 'Durch grüne Schluchten wandern & in smaragdgrünen Pools schwimmen', category: 'nature', recommendedDays: 2, extraCostChf: 45, lat: 22.8392, lng: 59.245 },
    { id: 'omn-wahiba', title: 'Wahiba Sands Wüste & Wüstencamp', description: '4x4-Dünenfahrt, Sonnenuntergang & Übernachtung unterm Sternenhimmel', category: 'adventure', recommendedDays: 2, extraCostChf: 160, lat: 22.4333, lng: 58.7833 },
    { id: 'omn-jebel', title: 'Nizwa, Jebel Shams & Balcony Walk', description: 'Grand Canyon Arabiens, historische Forts & Bergoasen', category: 'nature', recommendedDays: 3, extraCostChf: 65, lat: 23.2375, lng: 57.2636 },
  ],
  peru: [
    { id: 'per-machu', title: 'Cusco, Heiliges Tal & Machu Picchu', description: 'Inka-Ruinen, Zugfahrt & magisches Weltwunder in den Anden', category: 'culture', recommendedDays: 4.5, extraCostChf: 290, lat: -13.1631, lng: -72.545 },
    { id: 'per-trek', title: 'Anden-Trekking (Salkantay / Rainbow Mountain)', description: 'Hochgebirgspässe über 4500 m & türkise Gletscherlagunen', category: 'adventure', recommendedDays: 4, extraCostChf: 260, lat: -13.8699, lng: -71.303 },
    { id: 'per-arequipa', title: 'Arequipa & Colca Canyon Kondore', description: 'Weisse Kolonialstadt & gigantische Anden-Kondore', category: 'nature', recommendedDays: 3.5, extraCostChf: 115, lat: -16.409, lng: -71.5375 },
    { id: 'per-lima', title: 'Lima Kulinarik & Wüstenoase Huacachina', description: 'Ceviche-Weltklasseküche, Sandbuggy & Ballestas-Inseln', category: 'food', recommendedDays: 3, extraCostChf: 135, lat: -12.0464, lng: -77.0428 },
  ],
  azoren: [
    { id: 'azo-sete', title: 'Sete Cidades & Lagoa do Fogo', description: 'Vulkan-Kraterseen, Aussichtspunkte & Panoramawanderungen', category: 'nature', recommendedDays: 2, extraCostChf: 30, lat: 37.8667, lng: -25.7833 },
    { id: 'azo-furnas', title: 'Furnas Thermalquellen & Cozido', description: 'Baden in heissen vulkanischen Gärten & Erdofen-Eintopf', category: 'food', recommendedDays: 1.5, extraCostChf: 55, lat: 37.7736, lng: -25.3125 },
    { id: 'azo-whale', title: 'Whale Watching & Canyoning', description: 'Pottwale & Delfine im Atlantik + Wasserfall-Abseilen', category: 'wildlife', recommendedDays: 1.5, extraCostChf: 140, lat: 37.7412, lng: -25.6756 },
    { id: 'azo-nordeste', title: 'Nordeste Steilküsten & Teeplantagen', description: 'Europas einzige Teeplantage, Wasserfälle & wilde Ostküste', category: 'roadtrip', recommendedDays: 1.5, extraCostChf: 25, lat: 37.8317, lng: -25.1464 },
  ],
  'norwegen-lofoten': [
    { id: 'lof-reine', title: 'Reine, Reinebringen & Å', description: 'Ikonische Gipfel-Aussicht über rote Fischerhütten & Fjorde', category: 'nature', recommendedDays: 2, extraCostChf: 30, lat: 67.9325, lng: 13.0886 },
    { id: 'lof-beaches', title: 'Arktische Strände (Kvalvika & Haukland)', description: 'Wanderung zu türkisen Buchten zwischen steilen Granitwänden', category: 'nature', recommendedDays: 2, extraCostChf: 25, lat: 68.198, lng: 13.527 },
    { id: 'lof-kayak', title: 'Fjord-Kajak & Seeadler-RIB-Safari', description: 'Paddeln im glasklaren Wasser & Trollfjord-Bootstour', category: 'adventure', recommendedDays: 1.5, extraCostChf: 185, lat: 68.2342, lng: 14.5683 },
    { id: 'lof-hennings', title: 'Henningsvær & Nusfjord Fischerdörfer', description: 'Berühmter Fussballplatz, Galerien & Zimtschnecken-Cafés', category: 'culture', recommendedDays: 1.5, extraCostChf: 45, lat: 68.1539, lng: 14.2014 },
  ],
  jordanien: [
    { id: 'jor-petra', title: 'Felsenstadt Petra (Tag & Petra by Night)', description: 'Schatzhaus, Kloster Ad-Deir & versteckte Canyon-Pfade', category: 'culture', recommendedDays: 2, extraCostChf: 130, lat: 30.3285, lng: 35.4444 },
    { id: 'jor-wadirum', title: 'Wadi Rum Jeep-Safari & Wüstencamp', description: 'Marslandschaft, Kamelritt & Beduinen-Abendessen', category: 'adventure', recommendedDays: 1.5, extraCostChf: 145, lat: 29.5765, lng: 35.4194 },
    { id: 'jor-deadsea', title: 'Totes Meer & Wadi Mujib Canyoning', description: 'Schwerelos treiben & Wasser-Canyon durchwandern', category: 'beach', recommendedDays: 1.5, extraCostChf: 80, lat: 31.559, lng: 35.4732 },
    { id: 'jor-aqaba', title: 'Rotes Meer Schnorcheln (Aqaba)', description: 'Korallenriffe, versunkene Wracks & entspannter Ausklang', category: 'beach', recommendedDays: 1.5, extraCostChf: 65, lat: 29.5321, lng: 35.0063 },
  ],
  marokko: [
    { id: 'mar-marrakesch', title: 'Marrakesch Souks, Riads & Djemaa el Fna', description: 'Bunte Gassen, Jardin Majorelle, Hamam & Dachterrassen', category: 'culture', recommendedDays: 2, extraCostChf: 75, lat: 31.6295, lng: -7.9811 },
    { id: 'mar-sahara', title: 'Sahara Wüstencamp (Merzouga)', description: 'Sonnenuntergang auf den Erg-Chebbi-Dünen & Musik am Lagerfeuer', category: 'adventure', recommendedDays: 2.5, extraCostChf: 145, lat: 31.0802, lng: -4.0134 },
    { id: 'mar-atlas', title: 'Hoher Atlas & Aït-Ben-Haddou', description: 'Bergpässe, Lehmdörfer, Dadès-Schlucht & Tageswanderungen', category: 'roadtrip', recommendedDays: 2, extraCostChf: 55, lat: 31.047, lng: -7.1319 },
    { id: 'mar-essaouira', title: 'Atlantikstadt Essaouira & Surfen', description: 'Entspannte Hafenstadt, frischer Fisch & Meeresbrise', category: 'beach', recommendedDays: 1.5, extraCostChf: 45, lat: 31.5085, lng: -9.7595 },
  ],
  'suedtirol-dolomiten': [
    { id: 'dol-seceda', title: 'Seceda & Seiser Alm Wanderung', description: 'Spektakuläre Dolomiten-Grate & Einkehr auf Almen', category: 'nature', recommendedDays: 1, extraCostChf: 55, lat: 46.5994, lng: 11.7242 },
    { id: 'dol-dreizinnen', title: 'Drei Zinnen & Pragser Wildsee', description: 'Ikonische Umrundung & morgendlicher Blick auf den Bergsee', category: 'nature', recommendedDays: 1.5, extraCostChf: 45, lat: 46.6187, lng: 12.3022 },
    { id: 'dol-sella', title: 'Sella-Runde Passstrasse (Roadtrip)', description: 'Grödner-, Sella-, Pordoi- & Campolongopass am Stück', category: 'roadtrip', recommendedDays: 1, extraCostChf: 20, lat: 46.5088, lng: 11.7664 },
    { id: 'dol-wein', title: 'Südtiroler Weinstrasse & Törggelen', description: 'Kaltern, Bozen & Abendessen im Buschenschank', category: 'food', recommendedDays: 1, extraCostChf: 70, lat: 46.4133, lng: 11.2461 },
  ],
  'slowenien-soca': [
    { id: 'slo-soca', title: 'Soča-Tal Rafting & Canyoning', description: 'Wildwasser & Wasserfälle im smaragdgrünen Alpenfluss', category: 'adventure', recommendedDays: 1.5, extraCostChf: 120, lat: 46.3375, lng: 13.5525 },
    { id: 'slo-vrsic', title: 'Vršič-Pass & Triglav-Nationalpark', description: '50 Kehren Roadtrip, Tolmin-Klamm & Bergwanderung', category: 'roadtrip', recommendedDays: 1.5, extraCostChf: 30, lat: 46.4342, lng: 13.7436 },
    { id: 'slo-bled', title: 'Bleder See & Wocheiner See (Bohinj)', description: 'SUP/Ruderboot zur Insel, Burg & Vogel-Bergbahn', category: 'nature', recommendedDays: 1.5, extraCostChf: 55, lat: 46.3636, lng: 14.0938 },
    { id: 'slo-ljub', title: 'Ljubljana Altstadt & Fluss-Cafés', description: 'Autofreies Zentrum, Burg & abendliche Gastronomie', category: 'culture', recommendedDays: 1, extraCostChf: 40, lat: 46.0569, lng: 14.5058 },
  ],
  'piemont-ligurien': [
    { id: 'pie-langhe', title: 'Barolo-Weinberge & Degustation (Langhe)', description: 'Hügelstrassen, La Morra, Barolo & regionale Weinkeller', category: 'food', recommendedDays: 1.5, extraCostChf: 95, lat: 44.6105, lng: 7.9419 },
    { id: 'pie-alba', title: 'Alba, Trüffel & Osteria-Küche', description: 'Marktbummel, Tajarin mit Trüffel & entspannte Altstadt', category: 'culture', recommendedDays: 1, extraCostChf: 80, lat: 44.7009, lng: 8.0357 },
    { id: 'pie-cinque', title: 'Cinque Terre & Camogli Küstenwanderung', description: 'Bunte Steilküstendörfer, Zug-Hopping & Meerblick', category: 'beach', recommendedDays: 1.5, extraCostChf: 45, lat: 44.1461, lng: 9.6439 },
  ],
  faeroeer: [
    { id: 'far-vagar', title: 'Vágar: Múlafossur & See über dem Meer', description: 'Sørvágsvatn Klippenwanderung & Gásadalur Wasserfall', category: 'nature', recommendedDays: 1.5, extraCostChf: 45, lat: 62.1066, lng: -7.4357 },
    { id: 'far-kalsoy', title: 'Insel Kalsoy & Kallur Leuchtturm', description: 'Fähre & dramatischer Grat-Blick auf steile Atlantikwände', category: 'adventure', recommendedDays: 1.5, extraCostChf: 65, lat: 62.3712, lng: -6.7705 },
    { id: 'far-mykines', title: 'Mykines Papageientaucher-Insel', description: 'Bootsfahrt & Wanderung durch Tausende Seevögel', category: 'wildlife', recommendedDays: 1, extraCostChf: 115, lat: 62.1039, lng: -7.6442 },
    { id: 'far-saksun', title: 'Saksun, Tjørnuvík & Untersee-Tunnel', description: 'Grasdach-Häuser, schwarze Bucht & Panoramastrassen', category: 'roadtrip', recommendedDays: 1.5, extraCostChf: 45, lat: 62.2489, lng: -7.1758 },
  ],
  kirgisistan: [
    { id: 'kgz-songkul', title: 'Song-Kul Hochgebirgssee & Jurten-Camp', description: 'Übernachten bei Nomaden auf 3000 m & Reiten in der Steppe', category: 'adventure', recommendedDays: 3, extraCostChf: 145, lat: 41.842, lng: 75.158 },
    { id: 'kgz-karakol', title: 'Karakol & Ala-Kul Gletschersee-Trek', description: 'Mehrtägige Wanderung im Tian-Shan-Gebirge & heisse Quellen', category: 'nature', recommendedDays: 3.5, extraCostChf: 120, lat: 42.4907, lng: 78.3936 },
    { id: 'kgz-skazka', title: 'Issyk-Kul Südufer & Märchen-Canyon', description: 'Rote Sandsteinformationen, Adlerjäger & wildes Seeufer', category: 'roadtrip', recommendedDays: 2.5, extraCostChf: 75, lat: 42.1642, lng: 77.3508 },
    { id: 'kgz-bishkek', title: 'Bischkek Basare & Ala-Archa Schlucht', description: 'Osch-Basar, Seidenstrassen-Küche & Tageswanderung', category: 'culture', recommendedDays: 2, extraCostChf: 55, lat: 42.8746, lng: 74.5698 },
  ],
  'city-lissabon': [
    { id: 'lis-alfama', title: 'Alfama, Baixa & Tram 28', description: 'Gassen, Aussichtspunkte (Miradouros) & Fado-Abend', category: 'culture', recommendedDays: 1, extraCostChf: 30, lat: 38.7117, lng: -9.1303 },
    { id: 'lis-belem', title: 'Belém, Pastéis & LX Factory', description: 'Kloster, Torre de Belém, Streetfood & Kunstszene', category: 'food', recommendedDays: 1, extraCostChf: 35, lat: 38.696, lng: -9.2067 },
    { id: 'lis-sintra', title: 'Tagesausflug Sintra (Palácio da Pena)', description: 'Märchenschlösser im Nebelwald per Zug (40 Min.)', category: 'nature', recommendedDays: 1, extraCostChf: 55, lat: 38.7876, lng: -9.3906 },
    { id: 'lis-cascais', title: 'Strand & Küste in Cascais / Costa da Caparica', description: 'Atlantikluft, Fischrestaurant & Sonnenuntergang', category: 'beach', recommendedDays: 1, extraCostChf: 25, lat: 38.6979, lng: -9.4215 },
  ],
  'city-barcelona': [
    { id: 'bcn-gaudi', title: 'Sagrada Família, Park Güell & Casa Batlló', description: 'Gaudís Meisterwerke in Eixample & Gràcia', category: 'culture', recommendedDays: 1, extraCostChf: 80, lat: 41.4036, lng: 2.1744 },
    { id: 'bcn-gotic', title: 'Barri Gòtic, El Born & Tapas-Tour', description: 'Altstadtgassen, Boqueria-Markt & Pintxos-Bars', category: 'food', recommendedDays: 1, extraCostChf: 55, lat: 41.3833, lng: 2.1769 },
    { id: 'bcn-beach', title: 'Barceloneta Strand & Montjuïc Seilbahn', description: 'Meer, Beach-Bars & Panoramablick über die Stadt', category: 'beach', recommendedDays: 1, extraCostChf: 35, lat: 41.3784, lng: 2.1925 },
    { id: 'bcn-montserrat', title: 'Ausflug Kloster Montserrat', description: 'Felsformationen & Seilbahn 1 h ab Barcelona', category: 'nature', recommendedDays: 1, extraCostChf: 45, lat: 41.5933, lng: 1.8377 },
  ],
  'city-rom': [
    { id: 'rom-antike', title: 'Kolosseum, Forum Romanum & Palatin', description: 'Das Herz des antiken Roms', category: 'culture', recommendedDays: 1, extraCostChf: 45, lat: 41.8902, lng: 12.4922 },
    { id: 'rom-vatikan', title: 'Vatikan, Petersdom & Sixtinische Kapelle', description: 'Kuppel-Aufstieg & Weltklasse-Kunstsammlung', category: 'culture', recommendedDays: 1, extraCostChf: 50, lat: 41.9029, lng: 12.4534 },
    { id: 'rom-trastevere', title: 'Trastevere, Pantheon & Food-Walk', description: 'Trevi-Brunnen, Piazza Navona, Supplì, Pasta & Gelato', category: 'food', recommendedDays: 1, extraCostChf: 55, lat: 41.8897, lng: 12.4694 },
  ],
  'city-wien': [
    { id: 'wie-altstadt', title: 'Innere Stadt, Stephansdom & Kaffeehäuser', description: 'Hofburg, Ringstrasse & Melange im Café Central', category: 'culture', recommendedDays: 1, extraCostChf: 35, lat: 48.2085, lng: 16.3731 },
    { id: 'wie-schloss', title: 'Schloss Schönbrunn & Belvedere', description: 'Kaiserliche Gärten & Klimts „Der Kuss“', category: 'culture', recommendedDays: 1, extraCostChf: 55, lat: 48.1845, lng: 16.3122 },
    { id: 'wie-heuriger', title: 'Naschmarkt, Neubau & Heuriger in den Weinbergen', description: 'Schnitzel, Grüner Veltliner & Abendblick über Wien', category: 'food', recommendedDays: 1, extraCostChf: 60, lat: 48.2572, lng: 16.3408 },
  ],
  'city-budapest': [
    { id: 'bud-buda', title: 'Burgviertel, Fischerbastei & Parlament', description: 'Blick über die Donau & abendliche Lichterfahrt', category: 'culture', recommendedDays: 1, extraCostChf: 40, lat: 47.5022, lng: 19.0348 },
    { id: 'bud-therme', title: 'Széchenyi oder Gellért Thermalbad', description: 'Halber Tag Entspannung in historischen Heilquellen', category: 'beach', recommendedDays: 1, extraCostChf: 45, lat: 47.5187, lng: 19.0823 },
    { id: 'bud-ruin', title: 'Jüdisches Viertel, Streetfood & Ruin Bars', description: 'Szimpla Kert, Markthalle & entspanntes Nachtleben', category: 'food', recommendedDays: 1, extraCostChf: 45, lat: 47.4969, lng: 19.0633 },
  ],
  'city-prag': [
    { id: 'prg-old', title: 'Altstadt, Karlsbrücke & Prager Burg', description: 'Sonnenaufgang auf der Brücke & Blick vom Hradschin', category: 'culture', recommendedDays: 1, extraCostChf: 35, lat: 50.0865, lng: 14.4114 },
    { id: 'prg-beer', title: 'Letná Biergarten, Karlín & Brauerei-Tour', description: 'Tschechisches Bier, Cafés & modernes Viertel', category: 'food', recommendedDays: 1, extraCostChf: 45, lat: 50.0958, lng: 14.4222 },
    { id: 'prg-vysehrad', title: 'Vyšehrad, Moldau-Ufer & versteckte Gassen', description: 'Ruhige Festung über dem Fluss abseits der Massen', category: 'nature', recommendedDays: 1, extraCostChf: 20, lat: 50.0644, lng: 14.4179 },
  ],
  'city-london': [
    { id: 'lon-food', title: 'Borough Market, Southbank & Tower Bridge', description: 'Streetfood, Themse-Spaziergang & Sky Garden', category: 'food', recommendedDays: 1, extraCostChf: 55, lat: 51.5055, lng: -0.091 },
    { id: 'lon-west', title: 'Soho, Covent Garden & West-End-Show', description: 'Pubs, Musical/Theater & pulsierendes Zentrum', category: 'culture', recommendedDays: 1, extraCostChf: 110, lat: 51.5136, lng: -0.1365 },
    { id: 'lon-east', title: 'Shoreditch, Camden & Gratis-Museen', description: 'Street-Art, Vintage-Märkte & British/Tate Museum', category: 'culture', recommendedDays: 1, extraCostChf: 30, lat: 51.5245, lng: -0.0785 },
  ],
};

/**
 * Generates realistic fallback activity options for any destination (including newly added worldwide & custom destinations).
 */
export function getActivitiesForDestination(dest: Destination): ActivityOption[] {
  if (dest.activities && dest.activities.length > 0) {
    return dest.activities;
  }
  if (DESTINATION_ACTIVITIES[dest.id]) {
    return DESTINATION_ACTIVITIES[dest.id];
  }

  // Generate smart destination-aware activities based on destination metadata
  const baseLat = dest.coords?.lat;
  const baseLng = dest.coords?.lng;
  const isLong = dest.category === 'long';
  const scale = isLong ? 1.5 : dest.category === 'medium' ? 1.2 : 1.0;

  return [
    {
      id: `${dest.id}-act-highlights`,
      title: `Top-Highlights & Kultur in ${dest.name}`,
      description: dest.highlights.slice(0, 2).join(' · ') || 'Wichtigste Sehenswürdigkeiten & lokales Flair',
      category: 'culture',
      recommendedDays: Math.round(2 * scale * 2) / 2,
      extraCostChf: Math.round(70 * scale),
      lat: baseLat,
      lng: baseLng,
    },
    {
      id: `${dest.id}-act-nature`,
      title: `Natur, Nationalparks & Wandern`,
      description: `Spektakuläre Landschaften & Outdoor-Routen in ${dest.region}`,
      category: 'nature',
      recommendedDays: Math.round(2.5 * scale * 2) / 2,
      extraCostChf: Math.round(65 * scale),
      lat: baseLat ? baseLat + 0.18 : undefined,
      lng: baseLng ? baseLng + 0.22 : undefined,
    },
    {
      id: `${dest.id}-act-roadtrip`,
      title: dest.isRoadtrip ? 'Panoramastrassen & Roadtrip-Etappen' : 'Regionale Entdeckungstour & Tagesausflüge',
      description: dest.routeSummary,
      category: dest.isRoadtrip ? 'roadtrip' : 'adventure',
      recommendedDays: Math.round(2.5 * scale * 2) / 2,
      extraCostChf: Math.round(85 * scale),
      lat: baseLat ? baseLat - 0.15 : undefined,
      lng: baseLng ? baseLng + 0.15 : undefined,
    },
    {
      id: `${dest.id}-act-food`,
      title: 'Kulinarik, Märkte & lokale Erlebnisse',
      description: 'Streetfood, Kochkurs, Wein/Degustation & authentische Viertel',
      category: 'food',
      recommendedDays: Math.round(1.5 * scale * 2) / 2,
      extraCostChf: Math.round(90 * scale),
      lat: baseLat ? baseLat + 0.05 : undefined,
      lng: baseLng ? baseLng - 0.08 : undefined,
    },
    {
      id: `${dest.id}-act-relax`,
      title: 'Entspannung, Küste / Wellness & Pufferzeit',
      description: 'Bewusst Zeit zum Durchatmen, Baden oder spontanen Entdecken',
      category: 'beach',
      recommendedDays: Math.round(2 * scale * 2) / 2,
      extraCostChf: Math.round(50 * scale),
      lat: baseLat ? baseLat - 0.1 : undefined,
      lng: baseLng ? baseLng - 0.18 : undefined,
    },
  ];
}
