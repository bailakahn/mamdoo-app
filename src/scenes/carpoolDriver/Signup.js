import React from "react";
import { PhoneStep } from "_organisms";
import { useApp } from "_hooks";
import { useCarpoolAuth } from "_hooks/carpoolDriver";
import { t2 } from "_utils/lang";

const errorText = (result) => t2(result?.code || result?.error?.code || "carpoolDriver.errorGeneric");

// The phone number only: the provider decides what comes next, the PIN screen
// for a driver who has a PIN (ride drivers included), an SMS code otherwise.
export default function CarpoolSignup({ navigation }) {
  const app = useApp();
  const carpoolAuth = useCarpoolAuth();

  const onSubmit = async (phoneNumber) => {
    const result = await carpoolAuth.actions.start(phoneNumber);
    if (result?.success && result.method === "pin") return navigation.navigate("PinLogin", { phoneNumber });
    if (result?.success && result.ticket) {
      return navigation.navigate("VerifyCode", {
        purpose: "signin",
        phoneNumber,
        ticket: result.ticket,
        resendAfterSeconds: result.resendAfterSeconds,
      });
    }
    return errorText(result);
  };

  return (
    <PhoneStep
      step={1}
      totalSteps={3}
      testIDPrefix="carpool-signup"
      labels={{
        title: t2("carpoolDriver.signupTitle"),
        subtitle: t2("carpoolDriver.signupSubtitle"),
        placeholder: t2("carpoolDriver.phonePlaceholder"),
        hint: t2("carpoolDriver.signupSmsHint"),
        continue: t2("carpoolDriver.continue"),
      }}
      busy={carpoolAuth.isLoading}
      onSubmit={onSubmit}
      onClose={() => app.actions.removeApp()}
    />
  );
}
