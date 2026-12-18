import { MONTH_NAMES_DE } from '../data/swissHolidays';

export type SwissDepartureAirport = 'ZRH' | 'BSL' | 'GVA' | 'MXP';

export interface SwissDepartureAirportInfo {
  code: SwissDepartureAirport;
  city: string;
  label: string;
  shortNote: string;
}

export const SWISS_DEPARTURE_AIRPORTS: SwissDepartureAirportInfo[] = [
  { code: 'ZRH', city: 'Zürich', label: 'Zürich (ZRH)', shortNote: 'Standard ab Glarus (~1 h)' },
  { code: 'BSL', city: 'Basel', label: 'Basel (BSL)', shortNote: 'EuroAirport (easyJet-Hub)' },
  { code: 'GVA', city: 'Genf', label: 'Genf (GVA)', shortNote: 'Westschweiz' },
  { code: 'MXP', city: 'Mailand', label: 'Mailand (MXP)', shortNote: 'Oft günstig für Langstrecke' },
];

export const SWISS_DEPARTURE_LABELS: Record<SwissDepartureAirport, string> = {
  ZRH: 'Zürich (ZRH)',
  BSL: 'Basel (BSL)',
  GVA: 'Genf (GVA)',
  MXP: 'Mailand (MXP)',
};

export interface SavedFlightOption {
  id: string;
  departureAirport: SwissDepartureAirport;
  destinationIata: string;
  airline: string;
  isDirect: boolean;
  durationText?: string;
  pricePerPersonChf?: number;
  googleFlightsUrl: string;
  notes?: string;
}

export interface TrainAlternativeInfo {
  note: string;
  url: string;
}

export interface DestinationFlightMeta {
  iata: string;
  airportName: string;
  typicalAirlinesFromCH: string[];
  directFromZrh: boolean;
  alternateIatas?: string[];
  trainAlternative?: TrainAlternativeInfo;
}

export function buildSbbUrl(destinationName: string): string {
  const cleanDest = destinationName.trim() || 'Wien';
  return `https://www.sbb.ch/de/kaufen/pages/fahrplan/fahrplan.xhtml?von=${encodeURIComponent(
    'Zürich HB'
  )}&nach=${encodeURIComponent(cleanDest)}`;
}

export const DESTINATION_FLIGHT_META: Record<string, DestinationFlightMeta> = {
  // ================= KERN-WUNSCHZIELE =================
  balkan: {
    iata: 'TGD',
    airportName: 'Podgorica / Tirana (Montenegro & Albanien)',
    typicalAirlinesFromCH: ['Edelweiss', 'Chair', 'SWISS', 'Austrian'],
    directFromZrh: true,
    alternateIatas: ['TIA', 'TIV'],
  },
  georgien: {
    iata: 'TBS',
    airportName: 'Tiflis International (Georgien)',
    typicalAirlinesFromCH: ['Edelweiss', 'Lufthansa', 'Turkish Airlines'],
    directFromZrh: true,
  },
  'scottish-highlands': {
    iata: 'EDI',
    airportName: 'Edinburgh (Schottland)',
    typicalAirlinesFromCH: ['Edelweiss', 'easyJet', 'British Airways'],
    directFromZrh: true,
    alternateIatas: ['GLA', 'INV'],
  },
  'finnland-lappland': {
    iata: 'RVN',
    airportName: 'Rovaniemi / Kittilä (Lappland)',
    typicalAirlinesFromCH: ['Edelweiss', 'Finnair'],
    directFromZrh: true,
    alternateIatas: ['KTT', 'IVL'],
  },
  island: {
    iata: 'KEF',
    airportName: 'Reykjavík-Keflavík (Island)',
    typicalAirlinesFromCH: ['Icelandair', 'Edelweiss'],
    directFromZrh: true,
  },
  thailand: {
    iata: 'BKK',
    airportName: 'Bangkok Suvarnabhumi (Thailand)',
    typicalAirlinesFromCH: ['SWISS', 'Thai Airways', 'Emirates', 'Qatar Airways'],
    directFromZrh: true,
    alternateIatas: ['HKT'],
  },
  mexiko: {
    iata: 'CUN',
    airportName: 'Cancún International (Yucatán)',
    typicalAirlinesFromCH: ['Edelweiss', 'Air France', 'KLM', 'Iberia'],
    directFromZrh: true,
    alternateIatas: ['MEX'],
  },
  'usa-region': {
    iata: 'LAS',
    airportName: 'Las Vegas / US-Südwesten',
    typicalAirlinesFromCH: ['Edelweiss', 'SWISS', 'United', 'Delta'],
    directFromZrh: true,
    alternateIatas: ['SFO', 'LAX', 'JFK'],
  },
  botswana: {
    iata: 'MUB',
    airportName: 'Maun (Okavango Delta, via JNB)',
    typicalAirlinesFromCH: ['SWISS', 'Airlink', 'Qatar Airways', 'Ethiopian'],
    directFromZrh: false,
    alternateIatas: ['JNB', 'VFA'],
  },
  china: {
    iata: 'PEK',
    airportName: 'Peking Capital / Shanghai (China)',
    typicalAirlinesFromCH: ['SWISS', 'Air China', 'Lufthansa'],
    directFromZrh: true,
    alternateIatas: ['PVG'],
  },
  argentinien: {
    iata: 'EZE',
    airportName: 'Buenos Aires Ezeiza (Argentinien)',
    typicalAirlinesFromCH: ['SWISS', 'Iberia', 'Air France', 'LATAM'],
    directFromZrh: false,
  },
  'kanada-westen': {
    iata: 'YVR',
    airportName: 'Vancouver / Calgary (Westkanada)',
    typicalAirlinesFromCH: ['Edelweiss', 'Air Canada', 'SWISS'],
    directFromZrh: true,
    alternateIatas: ['YYC'],
  },
  neuseeland: {
    iata: 'AKL',
    airportName: 'Auckland (Neuseeland)',
    typicalAirlinesFromCH: ['Singapore Airlines', 'Qatar Airways', 'Emirates', 'Air New Zealand'],
    directFromZrh: false,
    alternateIatas: ['CHC'],
  },

  // ================= ZUSATZIDEEN & WELTWEITE TOP-REISEZIELE =================
  azoren: {
    iata: 'PDL',
    airportName: 'Ponta Delgada (São Miguel, Azoren)',
    typicalAirlinesFromCH: ['Edelweiss', 'TAP Air Portugal'],
    directFromZrh: true,
  },
  'norwegen-lofoten': {
    iata: 'EVE',
    airportName: 'Harstad/Narvik Evenes (Lofoten)',
    typicalAirlinesFromCH: ['Edelweiss', 'SAS', 'Norwegian'],
    directFromZrh: true,
    alternateIatas: ['BOO'],
  },
  jordanien: {
    iata: 'AMM',
    airportName: 'Amman Queen Alia (Jordanien)',
    typicalAirlinesFromCH: ['Royal Jordanian', 'Edelweiss', 'Turkish Airlines'],
    directFromZrh: true,
  },
  marokko: {
    iata: 'RAK',
    airportName: 'Marrakesch Menara (Marokko)',
    typicalAirlinesFromCH: ['Edelweiss', 'easyJet', 'Royal Air Maroc'],
    directFromZrh: true,
  },
  oman: {
    iata: 'MCT',
    airportName: 'Maskat International (Oman)',
    typicalAirlinesFromCH: ['Oman Air', 'Edelweiss', 'Qatar Airways', 'Emirates'],
    directFromZrh: true,
  },
  namibia: {
    iata: 'WDH',
    airportName: 'Windhoek Hosea Kutako (Namibia)',
    typicalAirlinesFromCH: ['Discover Airlines', 'Lufthansa', 'Qatar Airways', 'Ethiopian'],
    directFromZrh: false,
  },
  japan: {
    iata: 'NRT',
    airportName: 'Tokio Narita / Haneda (Japan)',
    typicalAirlinesFromCH: ['SWISS', 'ANA', 'JAL', 'Finnair'],
    directFromZrh: true,
    alternateIatas: ['HND', 'KIX'],
  },
  peru: {
    iata: 'LIM',
    airportName: 'Lima Jorge Chávez (Peru)',
    typicalAirlinesFromCH: ['Iberia', 'KLM', 'Air France', 'LATAM'],
    directFromZrh: false,
  },
  'italien-amalfi': {
    iata: 'NAP',
    airportName: 'Neapel / Florenz (Italien)',
    typicalAirlinesFromCH: ['SWISS', 'easyJet', 'ITA Airways'],
    directFromZrh: true,
    alternateIatas: ['FLR'],
    trainAlternative: {
      note: 'Per EuroCity & Frecciarossa ab Zürich via Mailand in ~5 h nach Florenz oder ~8 h nach Neapel.',
      url: buildSbbUrl('Firenze S.M.N.'),
    },
  },
  'portugal-madeira': {
    iata: 'FNC',
    airportName: 'Funchal (Madeira)',
    typicalAirlinesFromCH: ['Edelweiss', 'easyJet', 'TAP Air Portugal'],
    directFromZrh: true,
  },
  'griechenland-kykladen': {
    iata: 'JTR',
    airportName: 'Santorin / Athen (Kykladen)',
    typicalAirlinesFromCH: ['Edelweiss', 'SWISS', 'Aegean Airlines'],
    directFromZrh: true,
    alternateIatas: ['ATH', 'JMK'],
  },
  'spanien-andalusien': {
    iata: 'AGP',
    airportName: 'Málaga Costa del Sol (Andalusien)',
    typicalAirlinesFromCH: ['SWISS', 'easyJet', 'Vueling'],
    directFromZrh: true,
    alternateIatas: ['SVQ'],
  },
  irland: {
    iata: 'DUB',
    airportName: 'Dublin (Irland)',
    typicalAirlinesFromCH: ['SWISS', 'Aer Lingus', 'easyJet'],
    directFromZrh: true,
  },
  kroatien: {
    iata: 'SPU',
    airportName: 'Split / Dubrovnik (Dalmatien)',
    typicalAirlinesFromCH: ['Croatia Airlines', 'Edelweiss', 'SWISS', 'easyJet'],
    directFromZrh: true,
    alternateIatas: ['DBV', 'ZAD'],
  },
  'tuerkei-kappadokien': {
    iata: 'IST',
    airportName: 'Istanbul (weiter nach Kayseri ASR / Nevşehir NAV)',
    typicalAirlinesFromCH: ['Turkish Airlines', 'Pegasus', 'SWISS'],
    directFromZrh: true,
    alternateIatas: ['ASR', 'NAV'],
  },
  vietnam: {
    iata: 'HAN',
    airportName: 'Hanoi Noi Bai (Vietnam)',
    typicalAirlinesFromCH: ['Qatar Airways', 'Singapore Airlines', 'Turkish Airlines', 'Vietnam Airlines'],
    directFromZrh: false,
    alternateIatas: ['SGN'],
  },
  'bali-indonesien': {
    iata: 'DPS',
    airportName: 'Denpasar Ngurah Rai (Bali)',
    typicalAirlinesFromCH: ['Singapore Airlines', 'Qatar Airways', 'Emirates', 'KLM'],
    directFromZrh: false,
  },
  'sri-lanka': {
    iata: 'CMB',
    airportName: 'Colombo Bandaranaike (Sri Lanka)',
    typicalAirlinesFromCH: ['Edelweiss', 'Qatar Airways', 'Emirates', 'SriLankan'],
    directFromZrh: true,
  },
  suedkorea: {
    iata: 'ICN',
    airportName: 'Seoul Incheon (Südkorea)',
    typicalAirlinesFromCH: ['SWISS', 'Korean Air', 'Lufthansa', 'Finnair'],
    directFromZrh: true,
  },
  'costa-rica': {
    iata: 'SJO',
    airportName: 'San José Juan Santamaría (Costa Rica)',
    typicalAirlinesFromCH: ['Edelweiss', 'KLM', 'Air France', 'Iberia'],
    directFromZrh: true,
    alternateIatas: ['LIR'],
  },
  chile: {
    iata: 'SCL',
    airportName: 'Santiago de Chile',
    typicalAirlinesFromCH: ['Iberia', 'Air France', 'KLM', 'LATAM'],
    directFromZrh: false,
  },
  kolumbien: {
    iata: 'BOG',
    airportName: 'Bogotá El Dorado (Kolumbien)',
    typicalAirlinesFromCH: ['Edelweiss', 'Iberia', 'Air France', 'Avianca'],
    directFromZrh: true,
    alternateIatas: ['MDE'],
  },
  suedafrika: {
    iata: 'CPT',
    airportName: 'Kapstadt International (Südafrika)',
    typicalAirlinesFromCH: ['Edelweiss', 'SWISS', 'Qatar Airways', 'Emirates'],
    directFromZrh: true,
    alternateIatas: ['JNB'],
  },
  'tansania-sansibar': {
    iata: 'JRO',
    airportName: 'Kilimanjaro / Sansibar (Tansania)',
    typicalAirlinesFromCH: ['Edelweiss', 'Qatar Airways', 'Turkish Airlines', 'Ethiopian'],
    directFromZrh: true,
    alternateIatas: ['ZNZ'],
  },
  australien: {
    iata: 'SYD',
    airportName: 'Sydney Kingsford Smith (Australien)',
    typicalAirlinesFromCH: ['Singapore Airlines', 'Qatar Airways', 'Emirates', 'Qantas'],
    directFromZrh: false,
    alternateIatas: ['MEL', 'BNE'],
  },
  malediven: {
    iata: 'MLE',
    airportName: 'Malé Velana (Malediven)',
    typicalAirlinesFromCH: ['Edelweiss', 'Qatar Airways', 'Emirates', 'Turkish Airlines'],
    directFromZrh: true,
  },

  // ================= KURZTRIPS AB SCHWEIZ & HIDDEN GEMS =================
  'suedtirol-dolomiten': {
    iata: 'BZO',
    airportName: 'Bozen / Innsbruck (Südtirol)',
    typicalAirlinesFromCH: ['SkyAlps', 'SWISS'],
    directFromZrh: false,
    alternateIatas: ['INN', 'VRN'],
    trainAlternative: {
      note: 'Kein Flug nötig: ab Glarus/Zürich in ~3.5–4.5 h per Auto oder per Railjet/EC via Innsbruck nach Bozen.',
      url: buildSbbUrl('Bolzano/Bozen'),
    },
  },
  'slowenien-soca': {
    iata: 'LJU',
    airportName: 'Ljubljana Jože Pučnik (Slowenien)',
    typicalAirlinesFromCH: ['SWISS'],
    directFromZrh: true,
    trainAlternative: {
      note: 'Auch direkt ab CH per EuroCity via Sargans–Villach nach Lesce-Bled/Ljubljana oder per Auto (~6.5 h).',
      url: buildSbbUrl('Ljubljana'),
    },
  },
  'piemont-ligurien': {
    iata: 'TRN',
    airportName: 'Turin / Mailand (Piemont & Ligurien)',
    typicalAirlinesFromCH: ['SWISS', 'ITA Airways'],
    directFromZrh: false,
    alternateIatas: ['MXP', 'GOA'],
    trainAlternative: {
      note: 'Entspannt ohne Flug: per EuroCity ab Zürich/Arth-Goldau via Mailand in ~4–5 h nach Turin oder Genua.',
      url: buildSbbUrl('Torino Porta Nuova'),
    },
  },
  faeroeer: {
    iata: 'FAE',
    airportName: 'Vágar (Färöer-Inseln, via CPH)',
    typicalAirlinesFromCH: ['Atlantic Airways', 'SAS'],
    directFromZrh: false,
  },
  kirgisistan: {
    iata: 'FRU',
    airportName: 'Bischkek Manas (Kirgisistan, via IST)',
    typicalAirlinesFromCH: ['Turkish Airlines', 'Pegasus'],
    directFromZrh: false,
  },

  // ================= STÄDTETRIPS IN EUROPA =================
  'city-lissabon': {
    iata: 'LIS',
    airportName: 'Lissabon Humberto Delgado',
    typicalAirlinesFromCH: ['SWISS', 'TAP Air Portugal', 'easyJet'],
    directFromZrh: true,
  },
  'city-barcelona': {
    iata: 'BCN',
    airportName: 'Barcelona El Prat',
    typicalAirlinesFromCH: ['SWISS', 'Vueling', 'easyJet'],
    directFromZrh: true,
  },
  'city-rom': {
    iata: 'FCO',
    airportName: 'Rom Fiumicino',
    typicalAirlinesFromCH: ['SWISS', 'ITA Airways', 'easyJet'],
    directFromZrh: true,
    trainAlternative: {
      note: 'Per EuroCity & Frecciarossa ab Zürich/Arth-Goldau via Mailand in ~6.5 h direkt nach Roma Termini.',
      url: buildSbbUrl('Roma Termini'),
    },
  },
  'city-wien': {
    iata: 'VIE',
    airportName: 'Wien Schwechat',
    typicalAirlinesFromCH: ['SWISS', 'Austrian Airlines'],
    directFromZrh: true,
    trainAlternative: {
      note: 'Tipp ab Glarus/Sargans: Direkt per Railjet oder ÖBB Nightjet ohne Umsteigen ins Wiener Zentrum!',
      url: buildSbbUrl('Wien Hbf'),
    },
  },
  'city-prag': {
    iata: 'PRG',
    airportName: 'Prag Václav Havel',
    typicalAirlinesFromCH: ['SWISS', 'easyJet'],
    directFromZrh: true,
    trainAlternative: {
      note: 'Direkter Nightjet (Schlaf-/Liegewagen) ab Zürich HB über Nacht entspannt nach Prag.',
      url: buildSbbUrl('Praha hl.n.'),
    },
  },
  'city-london': {
    iata: 'LHR',
    airportName: 'London Heathrow / City / Gatwick',
    typicalAirlinesFromCH: ['SWISS', 'British Airways', 'easyJet'],
    directFromZrh: true,
    alternateIatas: ['LCY', 'LGW'],
    trainAlternative: {
      note: 'Flugfreie Option: per TGV ab Zürich/Basel nach Paris und mit dem Eurostar direkt nach London St Pancras.',
      url: buildSbbUrl('London St Pancras International'),
    },
  },
  'city-kopenhagen': {
    iata: 'CPH',
    airportName: 'Kopenhagen Kastrup',
    typicalAirlinesFromCH: ['SWISS', 'SAS', 'easyJet'],
    directFromZrh: true,
  },
  'city-amsterdam': {
    iata: 'AMS',
    airportName: 'Amsterdam Schiphol',
    typicalAirlinesFromCH: ['SWISS', 'KLM', 'easyJet'],
    directFromZrh: true,
    trainAlternative: {
      note: 'Direkter ÖBB Nightjet ab Zürich HB oder Basel SBB über Nacht nach Amsterdam Centraal.',
      url: buildSbbUrl('Amsterdam Centraal'),
    },
  },
  'city-budapest': {
    iata: 'BUD',
    airportName: 'Budapest Ferenc Liszt',
    typicalAirlinesFromCH: ['SWISS', 'Wizz Air', 'easyJet'],
    directFromZrh: true,
    trainAlternative: {
      note: 'Direkter EuroNight-Nachtzug ab Zürich HB & Sargans über Nacht nach Budapest Keleti.',
      url: buildSbbUrl('Budapest-Keleti'),
    },
  },
  'city-athen': {
    iata: 'ATH',
    airportName: 'Athen Eleftherios Venizelos',
    typicalAirlinesFromCH: ['SWISS', 'Aegean Airlines', 'easyJet'],
    directFromZrh: true,
  },
  'city-krakau': {
    iata: 'KRK',
    airportName: 'Krakau Johannes Paul II.',
    typicalAirlinesFromCH: ['SWISS', 'easyJet', 'LOT'],
    directFromZrh: true,
  },
  'city-edinburgh': {
    iata: 'EDI',
    airportName: 'Edinburgh',
    typicalAirlinesFromCH: ['Edelweiss', 'easyJet', 'British Airways'],
    directFromZrh: true,
  },
};

export function getDestinationFlightMeta(destinationId: string): DestinationFlightMeta | null {
  return DESTINATION_FLIGHT_META[destinationId] ?? null;
}

export function formatDateToIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface GoogleFlightsUrlParams {
  departureAirport: SwissDepartureAirport;
  destinationIata?: string;
  destinationName: string;
  outboundDate?: string; // YYYY-MM-DD
  returnDate?: string; // YYYY-MM-DD
  travelers?: number;
  nonstopOnly?: boolean;
}

/**
 * Builds a clean pre-filled Google Flights URL in German & CHF.
 * Falls back gracefully to destinationName when no IATA code is known (e.g. custom destinations).
 */
export function buildGoogleFlightsUrl(params: GoogleFlightsUrlParams): string {
  const target =
    params.destinationIata && /^[A-Z]{3}$/.test(params.destinationIata.trim().toUpperCase())
      ? params.destinationIata.trim().toUpperCase()
      : params.destinationName.trim();

  const queryParts: string[] = [`Flüge von ${params.departureAirport} nach ${target}`];

  if (params.outboundDate && params.returnDate) {
    queryParts.push(`am ${params.outboundDate} bis ${params.returnDate}`);
  } else if (params.outboundDate) {
    queryParts.push(`am ${params.outboundDate}`);
  }

  if (params.nonstopOnly) {
    queryParts.push('Direktflug');
  }

  const travelers = Math.max(1, Math.min(9, Math.round(params.travelers ?? 1)));
  if (travelers > 1) {
    queryParts.push(`${travelers} Erwachsene`);
  }

  return `https://www.google.com/travel/flights?hl=de&curr=CHF&q=${encodeURIComponent(
    queryParts.join(' ')
  )}`;
}

export interface GoogleFlightsExploreParams {
  departureAirport: SwissDepartureAirport;
  destinationName: string;
  month: number; // 1..12
  year: number;
}

/**
 * Opens Google Flights flexible price calendar / explore for that month & destination in CHF.
 */
export function buildGoogleFlightsExploreUrl(params: GoogleFlightsExploreParams): string {
  const monthName = MONTH_NAMES_DE[params.month - 1] ?? `${params.month}`;
  const query = `Flüge von ${params.departureAirport} nach ${params.destinationName.trim()} im ${monthName} ${params.year}`;
  return `https://www.google.com/travel/flights?hl=de&curr=CHF&q=${encodeURIComponent(query)}`;
}

export interface SkyscannerUrlParams {
  departureAirport: SwissDepartureAirport;
  destinationIata?: string;
  outboundDate?: string; // YYYY-MM-DD
  returnDate?: string; // YYYY-MM-DD
  travelers?: number;
  nonstopOnly?: boolean;
}

function isoToSkyscannerYymmdd(iso?: string): string | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [yyyy, mm, dd] = iso.split('-');
  return `${yyyy.slice(2)}${mm}${dd}`;
}

/**
 * Builds a secondary price comparison link on skyscanner.ch in CHF.
 */
export function buildSkyscannerChUrl(params: SkyscannerUrlParams): string {
  const dep = params.departureAirport.toLowerCase();
  const adults = Math.max(1, Math.min(8, Math.round(params.travelers ?? 1)));
  const preferDirects = params.nonstopOnly ? 'true' : 'false';
  const query = `?adultsv2=${adults}&cabinclass=economy&rtn=1&preferdirects=${preferDirects}&currency=CHF&locale=de-CH`;

  const iata = params.destinationIata?.trim().toLowerCase();
  if (!iata || !/^[a-z]{3}$/.test(iata)) {
    return `https://www.skyscanner.ch/transport/fluge/${dep}/${query}`;
  }

  const outCode = isoToSkyscannerYymmdd(params.outboundDate);
  const retCode = isoToSkyscannerYymmdd(params.returnDate);

  if (outCode && retCode) {
    return `https://www.skyscanner.ch/transport/fluge/${dep}/${iata}/${outCode}/${retCode}/${query}`;
  }
  if (outCode) {
    return `https://www.skyscanner.ch/transport/fluge/${dep}/${iata}/${outCode}/${query}`;
  }
  return `https://www.skyscanner.ch/transport/fluge/${dep}/${iata}/${query}`;
}
