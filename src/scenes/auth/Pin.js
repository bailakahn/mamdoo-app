import React from "react";
import { PinStep } from "_organisms";
import { useApp, usePhoneAuth } from "_hooks";
import { textFor, errorTextFor } from "./labels";

// Number + PIN. Signing in stores the session and the root moves on.
export default function AuthPin({ navigation, route }) {
  const app = useApp();
  const auth = usePhoneAuth();
  const tr = textFor(app.app);
  const errorText = errorTextFor(app.app);
  const phoneNumber = route?.params?.phoneNumber;

  const onSignIn = async (pin) => {
    const result = await auth.actions.pinSignIn(phoneNumber, pin);
    return result?.success ? null : errorText(result);
  };

  const onForgot = async () => {
    const result = await auth.actions.forgotPin(phoneNumber);
    if (!result?.success || !result.ticket) return errorText(result);
    navigation.navigate("Code", { purpose: "reset", phoneNumber, ticket: result.ticket, resendAfterSeconds: result.resendAfterSeconds });
    return null;
  };

  return (
    <PinStep
      phoneNumber={phoneNumber}
      labels={{
        title: tr("phoneAuth.pinTitle"),
        subtitle: tr("phoneAuth.pinSubtitle"),
        pinLabel: tr("phoneAuth.pinLabel"),
        hint: tr("phoneAuth.pinHint"),
        signIn: tr("phoneAuth.signIn"),
        forgot: tr("phoneAuth.forgotPin"),
        change: tr("phoneAuth.change"),
      }}
      busy={auth.isLoading}
      onSignIn={onSignIn}
      onForgot={onForgot}
      onChangeNumber={() => navigation.navigate("Phone")}
      onClose={() => app.actions.removeApp()}
    />
  );
}
