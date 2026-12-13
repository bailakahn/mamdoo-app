// "Mamadou D." — how a rider and a driver see each other. Works with the
// provider's `lastInitial` and with an older payload that still has `lastName`.
export const shortName = (person) => {
  if (!person) return "";
  const initial =
    person.lastInitial ||
    (person.lastName ? `${String(person.lastName).trim().charAt(0).toUpperCase()}.` : "");
  return [person.firstName, initial].filter(Boolean).join(" ");
};
