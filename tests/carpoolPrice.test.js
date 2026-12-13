import { formatGnf, stepPrice, isAtRecommended, cashDue } from "../src/utils/carpoolPrice";

test("prices read the way people write them", () => {
  expect(formatGnf(13500)).toBe("13\u00A0500\u00A0GNF");
  expect(formatGnf(500)).toBe("500\u00A0GNF");
});

test("the stepper moves by the server's step and never reaches zero", () => {
  expect(stepPrice(13500, 500, 1)).toBe(14000);
  expect(stepPrice(13500, 500, -1)).toBe(13000);
  expect(stepPrice(500, 500, -1)).toBe(500);
});

test("the recommended badge shows at or below the recommendation", () => {
  expect(isAtRecommended({ priceGnf: 5000, recommendedPriceGnf: 5000 })).toBe(true);
  expect(isAtRecommended({ priceGnf: 4500, recommendedPriceGnf: 5000 })).toBe(true);
  expect(isAtRecommended({ priceGnf: 6000, recommendedPriceGnf: 5000 })).toBe(false);
  expect(isAtRecommended({ priceGnf: 5000 })).toBe(false);
});

test("cash due is the fare for all seats minus the Mamdoo credit used", () => {
  expect(cashDue({ priceGnf: 5000, seats: 2 })).toBe(10000);
  expect(cashDue({ priceGnf: 5000, seats: 2, creditAppliedGnf: 3000 })).toBe(7000);
  expect(cashDue({ priceGnf: 5000, seats: 1, creditAppliedGnf: 8000 })).toBe(0);
});
