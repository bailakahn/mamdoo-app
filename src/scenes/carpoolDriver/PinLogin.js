import React from "react";
import { PinStep } from "_organisms";
import { useApp } from "_hooks";
import { useCarpoolAuth } from "_hooks/carpoolDriver";
import { t2 } from "_utils/lang";

const errorText = (result) => t2(result?.code || result?.error?.code || "carpoolDriver.errorGeneric");

// Number + PIN for a driver who already has one (ride drivers use the PIN of
// the ride app). No SMS. Signing in stores the session; the root moves on.
export default function CarpoolPinLogin({ navigation, route }) {
  const app = useApp();
  const carpoolAuth = useCarpoolAuth();
  const phoneNumber = route?.params?.phoneNumber;

  const onSignIn = async (pin) => {
    const result = await carpoolAuth.actions.loginWithPin(phoneNumber, pin);
    return result?.success ? null : errorText(result);
  };

  const onForgot = async () => {
    const result = await carpoolAuth.actions.forgotPin(phoneNumber);
    if (!result?.success || !result.ticket) return errorText(result);
    navigation.navigate("VerifyCode", { purpose: "reset", phoneNumber, ticket: result.ticket, resendAfterSeconds: result.resendAfterSeconds });
    return null;
  };

  return (
    <PinStep
      phoneNumber={phoneNumber}
      testIDPrefix="carpool"
      labels={{
        title: t2("carpoolDriver.pinLoginTitle"),
        subtitle: t2("carpoolDriver.pinLoginSubtitle"),
        pinLabel: t2("carpoolDriver.pinLabel"),
        hint: t2("carpoolDriver.pinLoginHint"),
        signIn: t2("carpoolDriver.signIn"),
        forgot: t2("carpoolDriver.forgotPin"),
        change: t2("carpoolDriver.changeShort"),
      }}
      busy={carpoolAuth.isLoading}
      onSignIn={onSignIn}
      onForgot={onForgot}
      onChangeNumber={() => navigation.navigate("Signup")}
      onClose={() => app.actions.removeApp()}
    />
  );
}
