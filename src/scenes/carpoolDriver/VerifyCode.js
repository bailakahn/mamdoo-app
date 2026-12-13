import React, { useEffect, useState } from "react";
import { CodeStep } from "_organisms";
import { useApp } from "_hooks";
import { useCarpoolAuth } from "_hooks/carpoolDriver";
import { t2 } from "_utils/lang";
import { formatPhone } from "_utils/phone";

const codeOf = (result) => result?.code || result?.error?.code;
const errorText = (result) => t2(codeOf(result) || "carpoolDriver.errorGeneric");

// The SMS code, for a sign-in ("signin": a good code signs in and the root moves
// on) or a forgotten PIN ("reset": a good code opens NewPin). The ticket from
// the previous step is a route param; without one, start again from the number.
export default function CarpoolVerifyCode({ navigation, route }) {
  const app = useApp();
  const carpoolAuth = useCarpoolAuth();
  const { purpose = "signin", phoneNumber, resendAfterSeconds } = route?.params || {};
  const reset = purpose === "reset";
  const [ticket, setTicket] = useState(route?.params?.ticket || null);
  const changeNumber = () => navigation.navigate("Signup");

  useEffect(() => {
    if (!ticket) changeNumber();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onVerify = async (code) => {
    const result = await carpoolAuth.actions.verifyCode(ticket, code);
    if (result?.success && result.resetTicket) {
      navigation.navigate("NewPin", { resetTicket: result.resetTicket });
      return null;
    }
    if (codeOf(result) === "errors.signinExpired") return changeNumber();
    // The root only swaps stacks for a complete session. A new driver stays in
    // this stack (React Navigation ignores a new initialRouteName once mounted),
    // so the profile step is opened from here.
    if (result?.success && result.needsProfile) {
      navigation.reset({ index: 0, routes: [{ name: "CompleteProfile" }] });
      return null;
    }
    return result?.success ? null : errorText(result);
  };

  const onResend = async () => {
    const result = await carpoolAuth.actions.resendCode(ticket);
    if (result?.success) {
      setTicket(result.ticket);
      return { resendAfterSeconds: result.resendAfterSeconds };
    }
    if (codeOf(result) === "errors.signinExpired") changeNumber();
    return { error: errorText(result) };
  };

  return (
    <CodeStep
      {...(!reset && { step: 2, totalSteps: 3 })}
      testIDPrefix="carpool-verify"
      resendAfterSeconds={resendAfterSeconds}
      labels={{
        title: t2(reset ? "carpoolDriver.forgotPinTitle" : "carpoolDriver.verifyTitle"),
        subtitle: phoneNumber
          ? t2("carpoolDriver.verifySubtitleTo", { phone: formatPhone(phoneNumber) })
          : t2("carpoolDriver.verifySubtitle"),
        continue: t2("carpoolDriver.continue"),
        resend: t2("carpoolDriver.resendCode"),
        resendIn: (seconds) => t2("carpoolDriver.resendCodeIn", { seconds }),
        resent: t2("carpoolDriver.codeResent"),
        changeNumber: t2("carpoolDriver.changeNumber"),
      }}
      busy={carpoolAuth.isLoading}
      onVerify={onVerify}
      onResend={onResend}
      onBack={() => (reset ? navigation.goBack() : changeNumber())}
      onChangeNumber={reset ? null : changeNumber}
      onClose={() => app.actions.removeApp()}
    />
  );
}
