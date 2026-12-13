import { useApi } from "_api";

// Emergency contacts, shared by every app surface (rider, ride driver, carpool
// driver): app/auth tells the provider who is calling from the usual headers.
// Both calls resolve to the server result, or null when offline.
export default function useEmergencyContacts() {
  const getRequest = useApi();

  const load = async () => {
    const result = await getRequest({ method: "GET", endpoint: "carpool/getEmergencyContacts" }).catch(() => null);
    return result?.success ? result.contacts || [] : null;
  };

  const save = async (contacts) =>
    getRequest({ method: "POST", endpoint: "carpool/saveEmergencyContacts", params: { contacts } }).catch(() => null);

  return { actions: { load, save } };
}
