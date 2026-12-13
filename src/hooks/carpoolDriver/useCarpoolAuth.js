import { useState } from "react";
import { useStore } from "_store";
import { useApi } from "_api";

// Owns the covoiturage driver's identity: sign-in, the SMS code step, a
// forgotten PIN, completing a brand new profile, and logging out. Kept apart
// from useCarpool, which owns the feature itself (cars, templates, trips).
//
// Sign-in starts with the phone number. The provider answers "pin" (a driver
// with a PIN, ride drivers included, signs in with number + PIN, no SMS) or
// "sms" (a new or unconfirmed number gets a code). Until the PIN or the code is
// accepted the app only holds a short-lived ticket, passed between screens as a
// route param; nothing is stored. The session is stored once the provider hands
// back an access token, which it only does after that proof.
//
// A human holds a ride session or a covoiturage session, never both — see the
// note by SET_CARPOOL_DRIVER in store/types.js. If this device still has a ride
// driver signed in when a covoiturage sign-in succeeds, that ride session is
// taken offline and cleared.
export default function useCarpoolAuth() {
  const getRequest = useApi();
  const [isLoading, setIsLoading] = useState(false);

  const {
    auth: { carpoolDriver, carpoolDriverLoaded, carpoolDriverRefreshed, partner },
    actions: {
      setCarpoolDriver,
      getCarpoolDriver,
      removeCarpoolDriver,
      setCarpoolDriverRefreshed,
      removePartner,
    },
  } = useStore();

  // A stale ride session on this device is taken offline with its own token
  // before it is dropped — the token disappears the moment removePartner runs.
  const clearStaleRideSession = async () => {
    if (!partner?.accessToken) return;
    await fetch(`${process.env.EXPO_PUBLIC_PROVIDER_URL}drivers/setOnline`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-mamdoo-access-token": partner.accessToken,
        app: "partner",
      },
      body: JSON.stringify({ isOnline: false }),
    }).catch(() => null);
    removePartner();
  };

  const post = async (endpoint, params) => {
    setIsLoading(true);
    const result = await getRequest({ method: "POST", endpoint, params }).catch((err) => ({ error: err }));
    setIsLoading(false);
    return result;
  };

  const signIn = async (result) => {
    if (!result?.success || !result.accessToken) return result;
    setCarpoolDriver(result);
    await clearStaleRideSession();
    return result;
  };

  // { method: "pin" } or { method: "sms", ticket, resendAfterSeconds }
  const start = (phoneNumber) => post("carpool/signupDriver", { phoneNumber });

  const loginWithPin = async (phoneNumber, pin) => signIn(await post("carpool/loginDriver", { phoneNumber, pin }));

  // Sign-in: returns the session (stored). Forgotten PIN: returns { resetTicket }.
  const verifyCode = async (ticket, code) => signIn(await post("carpool/verifyDriverCode", { ticket, code }));

  // A fresh code for the same step. The server refuses within 30 s of the last
  // one; the previous code stays valid next to the new one.
  const resendCode = (ticket) =>
    getRequest({ method: "POST", endpoint: "carpool/resendDriverCode", params: { ticket } }).catch((err) => ({ error: err }));

  const forgotPin = (phoneNumber) => post("carpool/forgotDriverPin", { phoneNumber });

  const resetPin = async (resetTicket, pin) => signIn(await post("carpool/resetDriverPin", { resetTicket, pin }));

  const completeProfile = async ({ firstName, lastName, pin, gender, referralCode }) => {
    setIsLoading(true);
    const result = await getRequest({
      method: "POST",
      endpoint: "carpool/completeDriverProfile",
      params: { firstName, lastName, pin, gender, ...(referralCode?.trim() && { referralCode: referralCode.trim() }) },
    }).catch((err) => ({ error: err }));
    setIsLoading(false);

    if (result?.success) setCarpoolDriver({ ...carpoolDriver, firstName, lastName, gender, needsProfile: false });
    return result;
  };

  const refresh = async () => {
    const result = await getRequest({ method: "GET", endpoint: "drivers/refresh" }).catch(
      () => null
    );
    if (result) setCarpoolDriver({ ...carpoolDriver, ...result });
    setCarpoolDriverRefreshed();
    return result;
  };

  const logout = async () => {
    await getRequest({ method: "POST", endpoint: "auth/logout" }).catch(() => null);
    removeCarpoolDriver();
  };

  return {
    carpoolDriver,
    carpoolDriverLoaded,
    carpoolDriverRefreshed,
    isLoading,
    actions: {
      loadSession: getCarpoolDriver,
      start,
      loginWithPin,
      verifyCode,
      resendCode,
      forgotPin,
      resetPin,
      completeProfile,
      refresh,
      logout,
    },
  };
}
