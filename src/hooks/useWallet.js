import { useCallback, useState } from "react";
import { useApi } from "_api";

// "Mon crédit Mamdoo": the rider's balance and its history.
export default function useWallet() {
  const getRequest = useApi();
  const [wallet, setWallet] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    const result = await getRequest({ method: "GET", endpoint: "user/getWallet" }).catch(() => null);
    setIsLoading(false);
    if (result?.success) setWallet(result);
    return result;
  }, []);

  return { wallet, isLoading, actions: { load } };
}
