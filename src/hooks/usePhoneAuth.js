import { useState } from "react";
import { useStore } from "_store";
import { useApi } from "_api";

// Sign-in for the rider app and the ride-hailing driver app (the carpool driver
// app has useCarpoolAuth). The `app` header already says which account type.
//
// Number first: the provider answers "pin" (an account with a PIN signs in with
// it, no SMS) or "register" (the sign-up form, then an SMS code). Until the PIN
// or the code is accepted the app only holds a short-lived ticket, passed
// between screens as a route param; nothing is stored. The session is stored
// once the provider hands back an access token, which it only does after proof.
export default function usePhoneAuth() {
  const getRequest = useApi();
  const [isLoading, setIsLoading] = useState(false);
  const {
    main: { app },
    auth: { carpoolDriver },
    actions: { setUser, setPartner, removeCarpoolDriver },
  } = useStore();

  const post = async (endpoint, params, { quiet = false } = {}) => {
    if (!quiet) setIsLoading(true);
    const result = await getRequest({ method: "POST", endpoint, params }).catch((err) => ({ error: err }));
    if (!quiet) setIsLoading(false);
    return result;
  };

  // A human holds one driver session: a ride sign-in drops a carpool session left
  // on this phone, as the old ride sign-up and login did.
  const signIn = (result) => {
    if (!result?.success || !result.accessToken) return result;
    const { success, ...session } = result;
    if (app === "client") setUser(session);
    else {
      setPartner(session);
      if (carpoolDriver?.accessToken) removeCarpoolDriver();
    }
    return result;
  };

  return {
    isLoading,
    actions: {
      // { method: "pin" | "register" }
      start: (phoneNumber) => post("auth/start", { phoneNumber }),
      pinSignIn: async (phoneNumber, pin) => signIn(await post("auth/pinSignIn", { phoneNumber, pin })),
      // { ticket, resendAfterSeconds } for the code step
      register: (form) => post("auth/register", form),
      // Sign-up: the session (stored). Forgotten PIN: { resetTicket }.
      verifyCode: async (ticket, code) => signIn(await post("auth/verifyCode", { ticket, code })),
      resendCode: (ticket) => post("auth/resendCode", { ticket }, { quiet: true }),
      forgotPin: (phoneNumber) => post("auth/forgotPinCode", { phoneNumber }, { quiet: true }),
      newPin: async (resetTicket, pin) => signIn(await post("auth/newPin", { resetTicket, pin })),
    },
  };
}
