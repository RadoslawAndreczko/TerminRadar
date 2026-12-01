/**
 * Ośrodki egzaminacyjne WORD (główne siedziby).
 *
 * `id` to nasz stały identyfikator zapisywany w monitors.organization_ids.
 * `externalId` uzupełnij identyfikatorem ośrodka z portalu zapisów, gdy
 * podłączysz prawdziwe źródło terminów (lib/slots/providers). Dzięki temu
 * zapisane obserwacje użytkowników nie zmienią się przy integracji.
 */
export type WordCenter = {
  id: number;
  name: string;
  city: string;
  voivodeship: string;
  externalId?: string | number;
};

export const WORD_CENTERS: readonly WordCenter[] = [
  // dolnośląskie
  { id: 1, name: "DORD Wrocław", city: "Wrocław", voivodeship: "dolnośląskie" },
  { id: 2, name: "WORD Jelenia Góra", city: "Jelenia Góra", voivodeship: "dolnośląskie" },
  { id: 3, name: "WORD Legnica", city: "Legnica", voivodeship: "dolnośląskie" },
  { id: 4, name: "WORD Wałbrzych", city: "Wałbrzych", voivodeship: "dolnośląskie" },
  // kujawsko-pomorskie
  { id: 5, name: "WORD Bydgoszcz", city: "Bydgoszcz", voivodeship: "kujawsko-pomorskie" },
  { id: 6, name: "WORD Toruń", city: "Toruń", voivodeship: "kujawsko-pomorskie" },
  { id: 7, name: "WORD Włocławek", city: "Włocławek", voivodeship: "kujawsko-pomorskie" },
  // lubelskie
  { id: 8, name: "WORD Lublin", city: "Lublin", voivodeship: "lubelskie" },
  { id: 9, name: "WORD Biała Podlaska", city: "Biała Podlaska", voivodeship: "lubelskie" },
  { id: 10, name: "WORD Chełm", city: "Chełm", voivodeship: "lubelskie" },
  { id: 11, name: "WORD Zamość", city: "Zamość", voivodeship: "lubelskie" },
  // lubuskie
  { id: 12, name: "WORD Gorzów Wielkopolski", city: "Gorzów Wielkopolski", voivodeship: "lubuskie" },
  { id: 13, name: "WORD Zielona Góra", city: "Zielona Góra", voivodeship: "lubuskie" },
  // łódzkie
  { id: 14, name: "WORD Łódź", city: "Łódź", voivodeship: "łódzkie" },
  { id: 15, name: "WORD Piotrków Trybunalski", city: "Piotrków Trybunalski", voivodeship: "łódzkie" },
  { id: 16, name: "WORD Sieradz", city: "Sieradz", voivodeship: "łódzkie" },
  { id: 17, name: "WORD Skierniewice", city: "Skierniewice", voivodeship: "łódzkie" },
  // małopolskie
  { id: 18, name: "MORD Kraków", city: "Kraków", voivodeship: "małopolskie" },
  { id: 19, name: "WORD Nowy Sącz", city: "Nowy Sącz", voivodeship: "małopolskie" },
  { id: 20, name: "WORD Tarnów", city: "Tarnów", voivodeship: "małopolskie" },
  // mazowieckie
  { id: 21, name: "WORD Warszawa", city: "Warszawa", voivodeship: "mazowieckie" },
  { id: 22, name: "WORD Ciechanów", city: "Ciechanów", voivodeship: "mazowieckie" },
  { id: 23, name: "WORD Ostrołęka", city: "Ostrołęka", voivodeship: "mazowieckie" },
  { id: 24, name: "WORD Płock", city: "Płock", voivodeship: "mazowieckie" },
  { id: 25, name: "WORD Radom", city: "Radom", voivodeship: "mazowieckie" },
  { id: 26, name: "WORD Siedlce", city: "Siedlce", voivodeship: "mazowieckie" },
  // opolskie
  { id: 27, name: "WORD Opole", city: "Opole", voivodeship: "opolskie" },
  // podkarpackie
  { id: 28, name: "WORD Rzeszów", city: "Rzeszów", voivodeship: "podkarpackie" },
  { id: 29, name: "WORD Krosno", city: "Krosno", voivodeship: "podkarpackie" },
  { id: 30, name: "WORD Przemyśl", city: "Przemyśl", voivodeship: "podkarpackie" },
  { id: 31, name: "WORD Tarnobrzeg", city: "Tarnobrzeg", voivodeship: "podkarpackie" },
  // podlaskie
  { id: 32, name: "WORD Białystok", city: "Białystok", voivodeship: "podlaskie" },
  { id: 33, name: "WORD Łomża", city: "Łomża", voivodeship: "podlaskie" },
  { id: 34, name: "WORD Suwałki", city: "Suwałki", voivodeship: "podlaskie" },
  // pomorskie
  { id: 35, name: "WORD Gdańsk", city: "Gdańsk", voivodeship: "pomorskie" },
  { id: 36, name: "WORD Słupsk", city: "Słupsk", voivodeship: "pomorskie" },
  // śląskie
  { id: 37, name: "WORD Katowice", city: "Katowice", voivodeship: "śląskie" },
  { id: 38, name: "WORD Bielsko-Biała", city: "Bielsko-Biała", voivodeship: "śląskie" },
  { id: 39, name: "WORD Częstochowa", city: "Częstochowa", voivodeship: "śląskie" },
  { id: 50, name: "WORD Rybnik", city: "Rybnik", voivodeship: "śląskie", externalId: 49 },
  // świętokrzyskie
  { id: 40, name: "WORD Kielce", city: "Kielce", voivodeship: "świętokrzyskie" },
  // warmińsko-mazurskie
  { id: 41, name: "WORD Olsztyn", city: "Olsztyn", voivodeship: "warmińsko-mazurskie" },
  { id: 42, name: "WORD Elbląg", city: "Elbląg", voivodeship: "warmińsko-mazurskie" },
  // wielkopolskie
  { id: 43, name: "WORD Poznań", city: "Poznań", voivodeship: "wielkopolskie" },
  { id: 44, name: "WORD Kalisz", city: "Kalisz", voivodeship: "wielkopolskie" },
  { id: 45, name: "WORD Konin", city: "Konin", voivodeship: "wielkopolskie" },
  { id: 46, name: "WORD Leszno", city: "Leszno", voivodeship: "wielkopolskie" },
  { id: 47, name: "WORD Piła", city: "Piła", voivodeship: "wielkopolskie" },
  // zachodniopomorskie
  { id: 48, name: "WORD Szczecin", city: "Szczecin", voivodeship: "zachodniopomorskie" },
  { id: 49, name: "WORD Koszalin", city: "Koszalin", voivodeship: "zachodniopomorskie" },
];

const BY_ID = new Map(WORD_CENTERS.map((center) => [center.id, center]));

export const WORD_CENTER_IDS = new Set(WORD_CENTERS.map((center) => center.id));

export function getWordCenter(id: number) {
  return BY_ID.get(id);
}

export function wordCenterName(id: number) {
  return BY_ID.get(id)?.name ?? `Ośrodek #${id}`;
}

/** Ośrodki pogrupowane po województwie (alfabetycznie) — do listy wyboru. */
export function wordCentersByVoivodeship() {
  const groups = new Map<string, WordCenter[]>();
  for (const center of WORD_CENTERS) {
    const list = groups.get(center.voivodeship) ?? [];
    list.push(center);
    groups.set(center.voivodeship, list);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "pl"))
    .map(([voivodeship, centers]) => ({
      voivodeship,
      centers: [...centers].sort((a, b) => a.city.localeCompare(b.city, "pl")),
    }));
}
