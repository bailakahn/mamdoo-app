import React from "react";
import { RatingFlow } from "_organisms";
import { useCarpool } from "_hooks/carpoolDriver";
import { t2 } from "_utils/lang";

// Rating the passengers after a trip: one at a time, skippable, so it never
// keeps the driver from getting on with their day.
export default function RateRiders({ navigation }) {
  const carpool = useCarpool();
  return (
    <RatingFlow
      tr={t2}
      ns="rateDriver"
      titleKey="riderTitle"
      loadPending={carpool.actions.loadPendingRatings}
      submitRating={carpool.actions.submitRating}
      onClose={() => navigation.navigate("HomeTab", { screen: "CarpoolDriverHome" })}
    />
  );
}
