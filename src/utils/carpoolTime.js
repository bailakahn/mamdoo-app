// Carpool times are shown in Conakry time, which is UTC+0 all year, so UTC
// getters give the local clock whatever timezone the phone is set to.

const pad = (n) => String(n).padStart(2, "0");

// "06:30"
export const formatTime = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};

export const isoDay = (value) => new Date(value).toISOString().slice(0, 10);

// "Aujourd'hui", "Demain", or "Jeu 12". `t` is passed in so client and partner
// screens use their own translation function; keys live in both namespaces as
// carpool.today / carpool.tomorrow / carpool.weekday_0..6.
export const dayLabel = (value, t, now = new Date()) => {
  if (!value) return "";
  const day = isoDay(value);
  if (day === isoDay(now)) return t("carpool.today");
  if (day === isoDay(now.getTime() + 24 * 60 * 60000)) return t("carpool.tomorrow");
  const d = new Date(value);
  return `${t(`carpool.weekday_${d.getUTCDay()}`)} ${pad(d.getUTCDate())}`;
};
