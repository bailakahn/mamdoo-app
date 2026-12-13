// Prices as people read them in Conakry: "13.500 GNF".
export const formatGnf = (value) =>
  `${String(Math.floor(value || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0")}\u00A0GNF`;

// The driver's price moves in the server's rounding step (500 GNF), never below one step.
export const stepPrice = (price, step, direction) => Math.max(step, (price || 0) + direction * step);

// A trip is "at the recommended price" when the driver kept it or went below.
export const isAtRecommended = (trip) =>
  !!trip?.recommendedPriceGnf && !!trip?.priceGnf && trip.priceGnf <= trip.recommendedPriceGnf;

// What the rider still hands over in cash once Mamdoo credit is taken off.
export const cashDue = (booking) =>
  Math.max(0, (booking?.priceGnf || 0) * (booking?.seats || 1) - (booking?.creditAppliedGnf || 0));
