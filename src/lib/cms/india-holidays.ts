/**
 * India's national public (gazetted) holidays. The built-in list seeds each
 * year automatically; `fetchIndiaHolidays` refreshes it from Google's public
 * "Holidays in India" calendar, which lists them as "Public holiday".
 */

const CALENDAR_URL = "https://calendar.google.com/calendar/ical/en.indian%23holiday%40group.v.calendar.google.com/public/basic.ics";

export type Holiday = { day: string; name: string };

const BUILT_IN: Record<string, [string, string][]> = {
  "2026": [
    ["2026-01-26", "Republic Day"],
    ["2026-03-04", "Holi"],
    ["2026-03-21", "Ramzan Id"],
    ["2026-03-26", "Rama Navami"],
    ["2026-03-31", "Mahavir Jayanti"],
    ["2026-04-03", "Good Friday"],
    ["2026-04-14", "Ambedkar Jayanti"],
    ["2026-05-01", "Buddha Purnima"],
    ["2026-05-28", "Bakrid"],
    ["2026-06-26", "Muharram/Ashura"],
    ["2026-08-15", "Independence Day"],
    ["2026-08-26", "Milad un-Nabi"],
    ["2026-09-04", "Janmashtami"],
    ["2026-10-02", "Mahatma Gandhi Jayanti"],
    ["2026-10-20", "Dussehra"],
    ["2026-11-08", "Diwali"],
    ["2026-11-24", "Guru Nanak Jayanti"],
    ["2026-12-25", "Christmas"],
  ],
  "2027": [
    ["2027-01-26", "Republic Day"],
    ["2027-03-10", "Ramzan Id"],
    ["2027-03-22", "Holi"],
    ["2027-03-26", "Good Friday"],
    ["2027-04-15", "Rama Navami"],
    ["2027-04-19", "Mahavir Jayanti"],
    ["2027-05-17", "Bakrid"],
    ["2027-05-20", "Buddha Purnima"],
    ["2027-06-16", "Muharram/Ashura"],
    ["2027-08-15", "Independence Day / Milad un-Nabi"],
    ["2027-08-25", "Janmashtami"],
    ["2027-10-02", "Mahatma Gandhi Jayanti"],
    ["2027-10-09", "Dussehra"],
    ["2027-10-29", "Diwali"],
    ["2027-11-14", "Guru Nanak Jayanti"],
    ["2027-12-25", "Christmas"],
  ],
};

export const BUILT_IN_YEARS = Object.keys(BUILT_IN);

export function builtInIndiaHolidays(year: string): Holiday[] {
  return (BUILT_IN[year] ?? []).map(([day, name]) => ({ day, name }));
}

/** Public holidays from the ICS text, merged per day ("Independence Day / Milad un-Nabi"). */
export function parseIndiaHolidays(ics: string, years: string[]): Holiday[] {
  const byDay = new Map<string, string>();
  for (const event of ics.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1)) {
    const start = /DTSTART;VALUE=DATE:(\d{4})(\d{2})(\d{2})/.exec(event);
    const summary = /\nSUMMARY:(.*)/.exec(event)?.[1]?.trim();
    if (!start || !summary || !/\nDESCRIPTION:Public holiday/.test(event) || !years.includes(start[1])) continue;
    const day = `${start[1]}-${start[2]}-${start[3]}`;
    const name = summary.replace(/\s*\(tentative\)/i, "").replace("Diwali/Deepavali", "Diwali").replace(/\\,/g, ",").slice(0, 80);
    byDay.set(day, byDay.has(day) ? `${byDay.get(day)} / ${name}` : name);
  }
  return [...byDay].sort(([a], [b]) => a.localeCompare(b)).map(([day, name]) => ({ day, name }));
}

export async function fetchIndiaHolidays(years: string[]): Promise<Holiday[]> {
  const response = await fetch(CALENDAR_URL, { signal: AbortSignal.timeout(10_000), cache: "no-store" });
  if (!response.ok) throw new Error(`Holiday calendar returned ${response.status}.`);
  return parseIndiaHolidays(await response.text(), years);
}
