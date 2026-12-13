import React from "react";
import { RatingFlow } from "_organisms";
import { useCarpool } from "_hooks";
import { t } from "_utils/lang";

// The rider rating their driver after a trip.
export default function RateTrip({ navigation }) {
  const carpool = useCarpool();
  return (
    <RatingFlow
      tr={t}
      ns="rate"
      titleKey="driverTitle"
      loadPending={carpool.actions.loadPendingRatings}
      submitRating={carpool.actions.submitRating}
      onClose={() => navigation.navigate("CarpoolHome")}
    />
  );
}
