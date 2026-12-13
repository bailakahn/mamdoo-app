import React from "react";
import { NewPinStep } from "_organisms";
import { useApp, usePhoneAuth } from "_hooks";
import { textFor, errorTextFor } from "./labels";

// Last step of "Code PIN oublié ?": the new PIN, then signed in with it.
export default function AuthNewPin({ navigation, route }) {
  const app = useApp();
  const auth = usePhoneAuth();
  const tr = textFor(app.app);

  const onSave = async (pin) => {
    const result = await auth.actions.newPin(route?.params?.resetTicket, pin);
    if (result?.success) return null;
    if ((result?.code || result?.error?.code) === "errors.signinExpired") return navigation.navigate("Phone");
    return errorTextFor(app.app)(result);
  };

  return (
    <NewPinStep
      labels={{
        title: tr("phoneAuth.newPinTitle"),
        subtitle: tr("phoneAuth.newPinSubtitle"),
        newPin: tr("phoneAuth.newPin"),
        repeat: tr("phoneAuth.repeatPin"),
        mismatch: tr("phoneAuth.pinMismatch"),
        hint: tr("phoneAuth.newPinHint"),
        save: tr("phoneAuth.newPinSave"),
      }}
      busy={auth.isLoading}
      onSave={onSave}
      onBack={() => navigation.navigate("Phone")}
      onClose={() => app.actions.removeApp()}
    />
  );
}
