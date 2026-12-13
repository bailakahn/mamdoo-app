import { useState, useCallback } from "react";
import { Alert } from "react-native";
import { useApi } from "_api";
import { t2 } from "_utils/lang";

// Owns every covoiturage API call on the driver side.
//
// Local state rather than the global store: unlike the rider flow, none of this is
// needed across screens simultaneously, and the day-of screen must always show
// what the server says right now rather than a cached copy that could be minutes
// stale while a driver is standing at a stop.
export default function useCarpool() {
  const getRequest = useApi();

  const [profile, setProfile] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [trips, setTrips] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const call = async ({ method = "POST", endpoint, params, silent = false }) => {
    const result = await getRequest({ method, endpoint, params }).catch((err) => ({
      error: err,
    }));

    if (!result?.success && !silent) {
      Alert.alert(t2("carpoolDriver.errorTitle"), errorMessage(result));
      return null;
    }
    return result;
  };

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    const result = await getRequest({
      method: "GET",
      endpoint: "carpool/getCarpoolProfile",
    }).catch(() => null);
    setIsLoading(false);

    if (result?.success) setProfile(result);
    return result;
  }, []);

  // Pilot access: "approved" opens the driver space, anything else shows the
  // waitlist. A network failure counts as approved so an outage never locks out a
  // driver mid-trip; the server still refuses anyone not let in.
  const loadAccess = async () => {
    const result = await getRequest({ method: "GET", endpoint: "carpool/getAccess" }).catch(() => null);
    return result?.success ? result.status : "approved";
  };

  const joinWaitlist = async () => {
    const result = await call({ endpoint: "carpool/joinWaitlist" });
    return result?.status || null;
  };

  const enroll = async () => {
    const result = await call({ endpoint: "carpool/enrollDriver" });
    if (result) await loadProfile();
    return result;
  };

  const saveCar = async (car) => {
    const result = await call({ endpoint: "carpool/saveCar", params: car });
    if (result) await loadProfile();
    return result;
  };

  const deleteCar = async (carId) => {
    const result = await call({ endpoint: "carpool/deleteCar", params: { carId } });
    if (result) await loadProfile();
    return result;
  };

  const setActiveCar = async (carId) => {
    const result = await call({ endpoint: "carpool/setActiveCar", params: { carId } });
    if (result) await loadProfile();
    return result;
  };

  const loadTemplates = useCallback(async () => {
    const result = await getRequest({
      method: "GET",
      endpoint: "carpool/getTemplates",
    }).catch(() => null);

    if (result?.success) setTemplates(result.templates);
    return result?.templates || [];
  }, []);

  const saveTemplate = async (template) => {
    const endpoint = template.templateId
      ? "carpool/updateTemplate"
      : "carpool/createTemplate";
    const result = await call({ endpoint, params: template });
    if (result) await loadTemplates();
    return result;
  };

  // The price step of the template form. Silent: a failed preview just leaves the
  // last one on screen, and the save itself still checks the price.
  const previewPrice = async (route) =>
    call({ endpoint: "carpool/previewTemplatePrice", params: route, silent: true });

  const deleteTemplate = async (templateId) => {
    const result = await call({
      endpoint: "carpool/deleteTemplate",
      params: { templateId },
    });
    if (result) await loadTemplates();
    return result;
  };

  const loadTrips = useCallback(async (scope = "upcoming") => {
    setIsLoading(true);
    const result = await getRequest({
      method: "GET",
      endpoint: "carpool/getDriverTrips",
      params: { scope },
    }).catch(() => null);
    setIsLoading(false);

    if (result?.success) setTrips(result.trips);
    return result?.trips || [];
  }, []);

  const confirmTrip = async (tripId, seatsOffered) => {
    const result = await call({
      endpoint: "carpool/confirmTrip",
      params: { tripId, ...(seatsOffered !== undefined && { seatsOffered }) },
    });
    return result;
  };

  const skipTrip = async (tripId) =>
    call({ endpoint: "carpool/skipTrip", params: { tripId } });

  // Tells riders at a stop the car is about `minutes` away. The server sends each
  // rider this once, so repeating the call is harmless.
  const notifyApproaching = async (tripId, stopIndex, minutes) =>
    call({ endpoint: "carpool/notifyApproaching", params: { tripId, stopIndex, minutes }, silent: true });

  // Test builds only: a trip from this template leaving in 20 minutes.
  const createTestTrip = async (templateId) =>
    call({ endpoint: "carpool/createTestTrip", params: { templateId } });

  const cancelTrip = async (tripId, reason) =>
    call({ endpoint: "carpool/cancelTrip", params: { tripId, reason } });

  // --- Day-of ---

  const getTrip = async (tripId) =>
    getRequest({ method: "GET", endpoint: "carpool/getTrip", params: { tripId } }).catch(
      () => null
    );

  // Ratings owed after trips. submitRating resolves to the server result, or
  // { success: false } on a network error, so the screen can say it failed.
  const loadPendingRatings = async () => {
    const result = await getRequest({ method: "GET", endpoint: "carpool/getPendingRatings" }).catch(() => null);
    return result?.success ? result.pending || [] : null;
  };

  const submitRating = async ({ tripId, rateeId, score, note }) =>
    getRequest({
      method: "POST",
      endpoint: "carpool/submitRating",
      params: { tripId, rateeId, score, note: note?.trim() || null },
    }).catch((err) => ({ success: false, error: err }));

  // A carpool driver registering their ride-hailing vehicle without switching apps.
  const addRideVehicle = async ({ model, licensePlate, cabTypeId }) =>
    call({ endpoint: "drivers/addCab", params: { model, licensePlate, cabTypeId } });

  // Account edits. Silent: the screens show the reason next to the field, using
  // describeError, instead of a generic alert.
  const editName = async ({ firstName, lastName }) => {
    const result = await call({ endpoint: "carpool/editDriverName", params: { firstName, lastName }, silent: true });
    if (result?.success) await loadProfile();
    return result;
  };

  const requestPhoneChange = async (phoneNumber) =>
    call({ endpoint: "carpool/requestPhoneChange", params: { phoneNumber }, silent: true });

  const confirmPhoneChange = async (code) => {
    const result = await call({ endpoint: "carpool/confirmPhoneChange", params: { code }, silent: true });
    if (result?.success) await loadProfile();
    return result;
  };

  const changePin = async ({ currentPin, newPin }) =>
    call({ endpoint: "carpool/changePin", params: { currentPin, newPin }, silent: true });

  // Self-declared gender: decides whether women-only trips are allowed.
  const setGender = async (gender) => {
    const result = await call({ endpoint: "carpool/setDriverGender", params: { gender } });
    if (result?.success) await loadProfile();
    return result;
  };

  const startTrip = async (tripId) =>
    call({ endpoint: "carpool/startTrip", params: { tripId } });

  const arriveAtStop = async (tripId, stopIndex, coords) =>
    call({ endpoint: "carpool/arriveAtStop", params: { tripId, stopIndex, ...coords } });

  const markAboard = async (bookingId) =>
    call({ endpoint: "carpool/markAboard", params: { bookingId } });

  // Not silent on failure: refusing a no-show because grace has not elapsed is
  // information the driver needs to see, not an error to swallow.
  const markNoShow = async (bookingId) =>
    call({ endpoint: "carpool/markNoShow", params: { bookingId } });

  const completeTrip = async (tripId) =>
    call({ endpoint: "carpool/completeTrip", params: { tripId } });

  const blockRider = async ({ riderId, reason, note = null, tripId = null, bookingId = null }) =>
    call({
      endpoint: "carpool/blockRider",
      params: { riderId, reason, note, tripId, bookingId },
    });

  const getBalance = async () =>
    getRequest({ method: "GET", endpoint: "carpool/getDriverBalance" }).catch(() => null);

  // --- Documents ---
  // The checklist itself is server-driven (configurations.carpoolDocuments), so
  // this hook never hard-codes which documents exist or which are required.

  const [documents, setDocuments] = useState([]);

  const loadDocuments = useCallback(async (carId) => {
    const result = await getRequest({
      method: "GET",
      endpoint: "carpool/getDocumentChecklist",
      params: carId ? { carId } : undefined,
    }).catch(() => null);

    if (result?.success) setDocuments(result.documents);
    return result?.documents || [];
  }, []);

  const uploadDocument = async (documentKey, localUri, carId) => {
    try {
      const { url, key } = await getRequest({
        method: "POST",
        endpoint: "carpool/requestUploadUrl",
        params: { documentKey, carId },
      });

      const fileResponse = await fetch(localUri);
      const blob = await fileResponse.blob();
      const s3Response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "image/jpeg" },
        body: blob,
      });
      if (!s3Response.ok) throw new Error(`S3 ${s3Response.status}`);

      await getRequest({
        method: "POST",
        endpoint: "carpool/updateDocumentKey",
        params: { documentKey, carId, s3Key: key },
      });

      await loadDocuments(carId);
      return true;
    } catch {
      Alert.alert(t2("carpoolDriver.errorTitle"), t2("carpoolDriver.errorGeneric"));
      return false;
    }
  };

  const submitDocuments = async (carId) => call({ endpoint: "carpool/submitDocuments", params: { carId } });

  const errorMessage = (result) => {
    const code = result?.error?.code || result?.code;
    const map = {
      "errors.carpoolPublicationBlocked": t2("carpoolDriver.errorBlocked"),
      "errors.carpoolNoRiders": t2("carpoolDriver.noRidersHint"),
      "errors.phoneTaken": t2("carpoolDriver.errPhoneTaken"),
      "errors.phoneSame": t2("carpoolDriver.errPhoneSame"),
      "errors.phoneNumber": t2("carpoolDriver.errPhoneInvalid"),
      "errors.rateLimited": t2("carpoolDriver.errTooManyCodes"),
      "errors.smsFailed": t2("carpoolDriver.errSmsFailed"),
      "errors.codeInvalid": t2("carpoolDriver.errorInvalidCode"),
      "errors.codeTooManyAttempts": t2("carpoolDriver.errCodeLocked"),
      "errors.pinWrong": t2("carpoolDriver.errPinWrong"),
      "errors.pinSame": t2("carpoolDriver.errPinSame"),
      "errors.pin": t2("carpoolDriver.errPinFormat"),
      "errors.nameLocked": t2("carpoolDriver.nameLockedHint"),
      "errors.firstName": t2("carpoolDriver.errName"),
      "errors.lastName": t2("carpoolDriver.errName"),
      "errors.carpoolRidersWaiting": t2("carpoolDriver.finishBlockedGeneric"),
      "errors.carpoolTooEarlyToStart": t2("carpoolDriver.tooEarlyToStart"),
      "errors.carpoolWomenOnlyDriver": t2("carpoolDriver.womenOnlyDriverError"),
      "errors.carpoolGraceNotElapsed": t2("carpoolDriver.errorGrace"),
      "errors.carpoolNoArrivalRecorded": t2("carpoolDriver.errorNoArrival"),
      "errors.carpoolEnrolmentNotActive": t2("carpoolDriver.errorNotActive"),
      "errors.carpoolNotEnrolled": t2("carpoolDriver.errorNotEnrolled"),
      "errors.carpoolInvalidRoute": t2("carpoolDriver.errorRoute"),
      "errors.carpoolTripNotPending": t2("carpoolDriver.errorNotPending"),
      "errors.carpoolCarNotFound": t2("carpoolDriver.errorCarNotFound"),
      "errors.carpoolNotYourPassenger": t2("carpoolDriver.errorNotYourPassenger"),
      "errors.carpoolSeatsBelowBooked": t2("carpoolDriver.errorSeatsBelowBooked"),
      "errors.carpoolTestTripUsed": t2("carpoolDriver.errorTestTripUsed"),
      "errors.carpoolPriceAboveCeiling": t2("carpoolDriver.errorPriceAboveCeiling"),
      "errors.carpoolPriceBelowMinimum": t2("carpoolDriver.errorPriceBelowMinimum"),
      "errors.carpoolPriceUnavailable": t2("carpoolDriver.errorPriceUnavailable"),
      "errors.carpoolNoAccess": t2("carpoolDriver.errorNoAccess"),
    };
    // Never the server's raw (English, technical) message: unknown codes get the
    // generic French line. Known codes, grace countdown included, are mapped above.
    return map[code] || t2("carpoolDriver.errorGeneric");
  };

  return {
    profile,
    templates,
    trips,
    documents,
    isLoading,
    actions: {
      editName,
      requestPhoneChange,
      confirmPhoneChange,
      changePin,
      describeError: errorMessage,
      addRideVehicle,
      loadPendingRatings,
      submitRating,
      setGender,
      loadAccess,
      joinWaitlist,
      loadProfile,
      enroll,
      saveCar,
      deleteCar,
      setActiveCar,
      loadTemplates,
      saveTemplate,
      previewPrice,
      deleteTemplate,
      loadTrips,
      confirmTrip,
      skipTrip,
      cancelTrip,
      notifyApproaching,
      createTestTrip,
      getTrip,
      startTrip,
      arriveAtStop,
      markAboard,
      markNoShow,
      completeTrip,
      blockRider,
      getBalance,
      loadDocuments,
      uploadDocument,
      submitDocuments,
    },
  };
}
