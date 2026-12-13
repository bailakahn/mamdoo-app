import React, { useEffect, useState } from "react";
import { CodeStep } from "_organisms";
import { useApp, usePhoneAuth } from "_hooks";
import { formatPhone } from "_utils/phone";
import { textFor, errorTextFor } from "./labels";

const codeOf = (result) => result?.code || result?.error?.code;

// The SMS code, after sign-up ("signin": a good code signs in, the root moves
// on) or for a forgotten PIN ("reset": a good code opens NewPin). The ticket is
// a route param; without one, start again from the number.
export default function AuthCode({ navigation, route }) {
  const app = useApp();
  const auth = usePhoneAuth();
  const tr = textFor(app.app);
  const errorText = errorTextFor(app.app);
  const { purpose = "signin", phoneNumber, resendAfterSeconds } = route?.params || {};
  const reset = purpose === "reset";
  const [ticket, setTicket] = useState(route?.params?.ticket || null);
  const toPhone = () => navigation.navigate("Phone");

  useEffect(() => {
    if (!ticket) toPhone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onVerify = async (code) => {
    const result = await auth.actions.verifyCode(ticket, code);
    if (result?.success && result.resetTicket) {
      navigation.navigate("NewPin", { resetTicket: result.resetTicket });
      return null;
    }
    if (codeOf(result) === "errors.signinExpired") return toPhone();
    return result?.success ? null : errorText(result);
  };

  const onResend = async () => {
    const result = await auth.actions.resendCode(ticket);
    if (result?.success) {
      setTicket(result.ticket);
      return { resendAfterSeconds: result.resendAfterSeconds };
    }
    if (codeOf(result) === "errors.signinExpired") toPhone();
    return { error: errorText(result) };
  };

  return (
    <CodeStep
      {...(!reset && { step: 3, totalSteps: 3 })}
      resendAfterSeconds={resendAfterSeconds}
      labels={{
        title: tr(reset ? "phoneAuth.forgotTitle" : "phoneAuth.codeTitle"),
        subtitle: tr("phoneAuth.codeSubtitle", { phone: formatPhone(phoneNumber) }),
        continue: tr("phoneAuth.continue"),
        resend: tr("phoneAuth.resend"),
        resendIn: (seconds) => tr("phoneAuth.resendIn", { seconds }),
        resent: tr("phoneAuth.resent"),
        changeNumber: tr("phoneAuth.changeNumber"),
      }}
      busy={auth.isLoading}
      onVerify={onVerify}
      onResend={onResend}
      onBack={() => navigation.goBack()}
      onChangeNumber={reset ? null : toPhone}
      onClose={() => app.actions.removeApp()}
    />
  );
}
