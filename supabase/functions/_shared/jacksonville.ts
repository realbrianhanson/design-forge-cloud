// Shared by the browser and the city importer. Do not use the host machine's zone.
export const EASTERN = 'America/New_York';
const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: EASTERN, year: 'numeric', month: '2-digit', day: '2-digit',
  hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit',
});

function easternParts(value: Date) {
  return Object.fromEntries(formatter.formatToParts(value).map(p => [p.type, p.value]));
}

export function jacksonvilleDay(value: Date | string = new Date()) {
  const p = easternParts(new Date(value));
  return `${p.year}-${p.month}-${p.day}`;
}

// Return null for invalid wall times (including the spring-forward gap).
// Check daylight time first to pick the earlier occurrence on fall-back day.
export function easternInstant(day: string, time = '00:00'): Date | null {
  const clock = time.length === 5 ? time + ':00' : time;
  const wall = Date.parse(`${day}T${clock}Z`);
  if (!Number.isFinite(wall)) return null;
  for (const offset of [4, 5]) {
    const instant = new Date(wall + offset * 3600000);
    const p = easternParts(instant);
    if (`${p.year}-${p.month}-${p.day}` === day && `${p.hour}:${p.minute}:${p.second}` === clock) return instant;
  }
  return null;
}
