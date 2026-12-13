import React from "react";
import { NewPinStep } from "_organisms";
import { useApp } from "_hooks";
import { useCarpoolAuth } from "_hooks/carpoolDriver";
import { t2 } from "_utils/lang";

// Last step of "Code PIN oublié ?": the new PIN, then signed in with it. The
// same PIN works in the ride-hailing driver app. The reset ticket is short-lived.
export default function CarpoolNewPin({ navigation, route }) {
  const app = useApp();
  const carpoolAuth = useCarpoolAuth();

  const onSave = async (pin) => {
    const result = await carpoolAuth.actions.resetPin(route?.params?.resetTicket, pin);
    if (result?.success) return null;
    const code = result?.code || result?.error?.code;
    if (code === "errors.signinExpired") return navigation.navigate("Signup");
    return t2(code || "carpoolDriver.errorGeneric");
  };

  return (
    <NewPinStep
      testIDPrefix="carpool"
      labels={{
        title: t2("carpoolDriver.newPinTitle"),
        subtitle: t2("carpoolDriver.newPinSubtitle"),
        newPin: t2("carpoolDriver.newPin"),
        repeat: t2("carpoolDriver.repeatPin"),
        mismatch: t2("carpoolDriver.pinMismatch"),
        hint: t2("carpoolDriver.pinHint"),
        save: t2("carpoolDriver.newPinSave"),
      }}
      busy={carpoolAuth.isLoading}
      onSave={onSave}
      onBack={() => navigation.navigate("Signup")}
      onClose={() => app.actions.removeApp()}
    />
  );
}
