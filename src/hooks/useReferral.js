import { useCallback, useState } from "react";
import { useApi } from "_api";

// "Mon code" on every surface. The server tells rider from driver by the app
// header the request already carries, so this hook needs no role.
export default function useReferral() {
  const getRequest = useApi();
  const [referral, setReferral] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    const result = await getRequest({ method: "GET", endpoint: "user/getMyReferral" }).catch(() => null);
    setIsLoading(false);
    if (result?.success) setReferral(result);
    return result;
  }, []);

  // Resolves to { ok } or { code } with the server's error code.
  const applyCode = async (code) => {
    const result = await getRequest({ method: "POST", endpoint: "user/applyReferralCode", params: { code } }).catch((err) => ({
      error: err,
    }));
    if (result?.success) {
      setReferral((r) => (r ? { ...r, appliedCode: result.code, canApplyCode: false } : r));
      return { ok: true };
    }
    return { ok: false, code: result?.error?.code || "errors.crashErrorTitle" };
  };

  return { referral, isLoading, actions: { load, applyCode } };
}
