export const DEFAULT_TIME_ZONE = "Asia/Tokyo";
const cities = {
  "Asia/Tokyo": "도쿄", "Asia/Seoul": "서울", "Asia/Taipei": "타이베이",
  "Asia/Hong_Kong": "홍콩", "Asia/Shanghai": "상하이", "Asia/Bangkok": "방콕",
  "Asia/Singapore": "싱가포르", "Asia/Dubai": "두바이", "Asia/Kolkata": "콜카타",
  "Asia/Calcutta": "콜카타", "Europe/London": "런던", "Europe/Paris": "파리",
  "Europe/Rome": "로마", "Europe/Berlin": "베를린", "Europe/Madrid": "마드리드",
  "America/New_York": "뉴욕", "America/Los_Angeles": "로스앤젤레스",
  "America/Chicago": "시카고", "America/Vancouver": "밴쿠버", "Pacific/Honolulu": "호놀룰루",
  "Australia/Sydney": "시드니", "Pacific/Auckland": "오클랜드", "UTC": "세계 표준시",
};
export function isTimeZone(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; }
  catch { return false; }
}
export function resolveTimeZone(value) {
  return isTimeZone(value) ? value : DEFAULT_TIME_ZONE;
}
export function withTripTimeZone(trip, overrides = {}) {
  if (!trip) return null;
  const selected = overrides?.[trip.id ?? trip.trip_id];
  return { ...trip, timeZone: resolveTimeZone(isTimeZone(selected) ? selected : trip.timeZone || trip.time_zone) };
}
export function timeZoneChoices(query = "") {
  const zones = [...new Set([DEFAULT_TIME_ZONE, ...Object.keys(cities), ...(Intl.supportedValuesOf?.("timeZone") ?? [])])];
  if (isTimeZone(query)) zones.push(query);
  const searchable = (value) => value.toLocaleLowerCase().replace(/[\s_/]+/g, "");
  const needle = searchable(query);
  return [...new Set(zones)].filter((zone) => isTimeZone(zone) && searchable(`${zone} ${cities[zone] || ""}`).includes(needle));
}
export function timeZoneLabel(zone, now = new Date()) {
  const valid = resolveTimeZone(zone);
  const offset = new Intl.DateTimeFormat("en", { timeZone: valid, timeZoneName: "longOffset" })
    .formatToParts(now).find((part) => part.type === "timeZoneName")?.value.replace("GMT", "UTC");
  return `${cities[valid] || valid.split("/").at(-1).replaceAll("_", " ")} · ${offset}`;
}
export function localClock(now, zone) {
  return new Intl.DateTimeFormat("ko-KR", { timeZone: resolveTimeZone(zone), hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
}
