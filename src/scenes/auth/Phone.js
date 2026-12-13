import React from "react";
import { PhoneStep } from "_organisms";
import { useApp, usePhoneAuth } from "_hooks";
import { textFor, errorTextFor } from "./labels";

// Step 1 for riders and ride drivers: the number. An account with a PIN goes to
// the PIN screen; any other number to the sign-up form.
export default function AuthPhone({ navigation }) {
  const app = useApp();
  const auth = usePhoneAuth();
  const tr = textFor(app.app);

  const onSubmit = async (phoneNumber) => {
    const result = await auth.actions.start(phoneNumber);
    if (result?.success && result.method === "pin") return navigation.navigate("Pin", { phoneNumber });
    if (result?.success && result.method === "register") return navigation.navigate("SignUp", { phoneNumber });
    return errorTextFor(app.app)(result);
  };

  return (
    <PhoneStep
      step={1}
      totalSteps={3}
      labels={{
        title: tr("phoneAuth.phoneTitle"),
        subtitle: tr("phoneAuth.phoneSubtitle"),
        placeholder: tr("phoneAuth.phonePlaceholder"),
        hint: tr("phoneAuth.phoneHint"),
        continue: tr("phoneAuth.continue"),
      }}
      busy={auth.isLoading}
      onSubmit={onSubmit}
      onClose={() => app.actions.removeApp()}
    />
  );
}
