import React, { useEffect, useState } from "react";
import { t2, t } from "_utils/lang";
import { useApi } from "_api";
import { useStore } from "_store";
import useLocation from "./partner/useLocation";
import useApp from "./useApp";

export default function usePartner() {
  const getRequest = useApi();
  const location = useLocation();
  const app = useApp();

  const [formPartner, setFormPartner] = useState({
    firstName: "",
    lastName: "",
    phoneNumber: "",
    pin: "",
    cab: {
      cabTypeId: app.cabTypes[0]?._id,
      model: "",
      licensePlate: "",
      owner: false,
    },
    municipality: "Ratoma",
    neighborhood: "",
    base: "",
  });

  const [auth, setAuth] = useState({ phoneNumber: "", pin: "" });
  const [formError, setFormError] = useState(false);
  const [ridesHistory, setRidesHistory] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [statusToggleError, setStatusToggleError] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationError, setVerificationError] = useState(false);
  const [uploadError, setUploadError] = useState(false);

  const [forgotPinUser, setForgotPinUser] = useState({
    phoneNumber: "",
    pin: "",
    pinValidation: "",
    code: "",
  });

  const [forgotPinError, setForgotPinError] = useState(false);

  const {
    auth: { partner, partnerLoaded, partnerRefreshed, uploadDocuments, documentsSubmitted, carpoolDriver },
    actions: { getPartner, setPartner, removePartner, setPartnerRefreshed, setUploadDocuments, setUploadDocument, setDocumentsSubmitted, removeCarpoolDriver },
  } = useStore();

  // The mirror of useCarpoolAuth's clearStaleRideSession — a human starting a ride
  // session on this device should not leave a carpool one sitting underneath it.
  // No server call needed here the way the other direction needs drivers/setOnline:
  // carpool never sets a ride-dispatch-relevant flag, so there is nothing to tell
  // the server before dropping it locally.
  const clearStaleCarpoolSession = () => {
    if (carpoolDriver?.accessToken) removeCarpoolDriver();
  };

  useEffect(() => {
    if (!partner) getPartner();
  }, []);

  const updateLocation = async () => {
    const { latitude, longitude } = await location.actions.getCurrentPosition();

    getRequest({
      method: "POST",
      endpoint: "user/updateDriverLocation",
      params: {
        coordinates: [longitude, latitude],
        type: "Point",
      },
    });
  };

  const savePartner = () => {
    setIsLoading(true);
    setFormError(false);
    if (/\d/.test(formPartner.firstName) || !formPartner.firstName.length) {
      setFormError(t2("errors.firstName"));
      setIsLoading(false);
      return;
    }

    if (/\d/.test(formPartner.lastName) || !formPartner.lastName.length) {
      setFormError(t2("errors.lastName"));
      setIsLoading(false);
      return;
    }

    if (
      !/^\d+$/.test(formPartner.phoneNumber) ||
      !formPartner.phoneNumber.length
    ) {
      setIsLoading(false);
      setFormError(t2("errors.phoneNumber"));
      return;
    }

    if (/\d/.test(formPartner.cab.model) || !formPartner.cab.model.length) {
      setIsLoading(false);
      setFormError(t2("errors.cabModel"));
      return;
    }

    if (!formPartner.cab.cabTypeId) {
      setIsLoading(false);
      setFormError(t2("errors.cabType"));
      return;
    }

    // if (!settings.REGEX.licencePlate.test(formPartner.cab.licensePlate)) {
    //   setIsLoading(false);
    //   setFormError(t2("errors.licensePlate"));
    //   return;
    // }

    getRequest({
      method: "POST",
      endpoint: "drivers/save",
      params: {
        ...formPartner,
        currentLocation: {
          type: "Point",
          coordinates: [
            location.location?.longitude || 0,
            location.location?.latitude || 0,
          ],
        },
      },
    })
      .then((newPartner) => {
        setPartner(newPartner);
        clearStaleCarpoolSession();
      })
      .catch((err) => {
        console.log(err);
        setFormError(t2(err?.code || "errors.crashErrorTitle"));
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const loginPartner = () => {
    setIsLoading(true);
    setFormError(false);

    if (!/^\d+$/.test(auth.phoneNumber) || !auth.phoneNumber.length) {
      setIsLoading(false);
      setFormError(t2("errors.phoneNumber"));
      return;
    }

    getRequest({
      method: "POST",
      endpoint: "auth/login",
      params: auth,
    })
      .then((user) => {
        setPartner(user);
        clearStaleCarpoolSession();
      })
      .catch((err) => {
        console.log(err);
        setFormError(t2(err.code || "errors.crashErrorTitle"));
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const changeStatus = () => {
    const originalIsOnline = partner.isOnline;
    setIsTogglingStatus(true);
    setPartner({ ...partner, isOnline: !originalIsOnline });

    getRequest({
      method: "POST",
      endpoint: "drivers/status",
    })
      .then(({ isOnline }) => {
        setPartner({ ...partner, isOnline });
      })
      .catch(() => {
        setPartner({ ...partner, isOnline: originalIsOnline });
        setStatusToggleError(true);
      })
      .finally(() => {
        setIsTogglingStatus(false);
      });
  };

  const saveChanges = (editPartner, setShowSuccess, setIsEdit) => {
    setIsLoading(true);
    getRequest({
      method: "POST",
      endpoint: "drivers/edit",
      params: {
        ...editPartner,
        _id: partner.userId,
        cab: undefined,
        phoneNumber: undefined,
      },
    })
      .then((newValues) => {
        setPartner({ ...partner, ...newValues });
        setShowSuccess(true);
        setTimeout(() => {
          setIsEdit(false);
          setShowSuccess(false);
        }, 1000);
      })
      .catch((err) => {
        console.log(err);
        setFormError(t2(err.code || "errors.crashErrorTitle"));
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const getRidesHistory = () => {
    setIsLoading(true);
    getRequest({
      method: "POST",
      endpoint: "rides/drivers/history",
    })
      .then((data) => {
        setRidesHistory(data);
      })
      .catch((err) => {
        console.log(err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const getMoreRidesHistory = (from) => {
    getRequest({
      method: "POST",
      endpoint: "rides/drivers/history",
      params: { from },
    })
      .then((data) => {
        setRidesHistory([...ridesHistory, ...data]);
      })
      .catch((err) => {
        console.log(err);
      });
  };

  const refresh = () => {
    setIsLoading(true);
    getRequest({
      method: "GET",
      endpoint: "drivers/refresh",
    })
      .then((data) => {
        setPartner({ ...partner, ...data });
      })
      .catch((err) => {
        console.log(err);
        logout();
      })
      .finally(() => {
        setIsLoading(false);
        setPartnerRefreshed();
      });
  };

  // For screens that watch for a decision (useLiveStatus): reads the account
  // without storing it and, unlike refresh, never signs out on a network error.
  const peekAccount = () => getRequest({ method: "GET", endpoint: "drivers/refresh" }).catch(() => null);
  const applyAccount = (data) => data && setPartner({ ...partner, ...data });

  const deleteAccount = () => {
    setIsLoading(true);
    setFormError(false);

    logout();

    getRequest({
      method: "POST",
      endpoint: "drivers/delete",
    })
      .catch((err) => {
        console.log(err);
        setFormError(t2(err.code || "errors.crashErrorTitle"));
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const logout = () => {
    setIsLoading(true);
    getRequest({
      method: "POST",
      endpoint: "auth/logout",
    })
      .then(() => {
        removePartner();
      })
      .catch((err) => {
        console.log(err);
        setFormError(t2(err.code || "errors.crashErrorTitle"));
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const verifyAccount = () => {
    setIsLoading(true);
    if (!verificationCode) {
      setIsLoading(false);
      setVerificationError(t("errors.empty"));
    }

    getRequest({
      method: "POST",
      endpoint: "auth/verifyAccount",
      params: {
        code: verificationCode,
      },
    })
      .then((res) => {
        console.log({ res });
        if (res.success) setPartner({ ...partner, verified: true });
        else {
          if (res?.tooManyAttempts) setVerificationError(t("errors.codeTooManyAttempts"));
          else if (res?.isUsed) setVerificationError(t("errors.isUsed"));
          else if (res?.expired) setVerificationError(t("errors.expired"));
          else if (res?.notFound) setVerificationError(t("errors.notFound"));
          else setVerificationError(t("errors.invalidCode"));
        }
      })
      .catch((err) => {
        console.log(err);
        setVerificationError(t("errors.invalidCode"));
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const resend = () => {
    setIsLoading(true);
    getRequest({
      method: "POST",
      endpoint: "auth/resend-no-auth",
      params: {
        phoneNumber: partner?.phoneNumber,
        app: "partner",
      },
    })
      .catch((err) => {
        console.log(err);
        setVerificationError(t("errors.crashErrorTitle"));
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const sendForgotPinVerification = (navigation) => {
    setIsLoading(true);
    setPartner({ phoneNumber: forgotPinUser.phoneNumber });
    getRequest({
      method: "POST",
      endpoint: "drivers/forgotPin",
      params: {
        phoneNumber: forgotPinUser.phoneNumber,
      },
    })
      .then(({ success }) => {
        if (success) navigation.navigate("ResetPin");
        else setForgotPinError(t("errors.phoneNumber"));
      })
      .catch((err) => {
        console.log(err);
        setForgotPinError(t("errors.crashErrorTitle"));
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const resetPin = () => {
    setIsLoading(true);
    if (
      !partner.phoneNumber ||
      !forgotPinUser.pin ||
      !forgotPinUser.pinValidation ||
      forgotPinUser.pin !== forgotPinUser.pinValidation
    ) {
      setIsLoading(false);
      setVerificationError(t2("errors.pinValidation"));
      return;
    }

    getRequest({
      method: "POST",
      endpoint: "drivers/resetpin",
      params: { ...forgotPinUser, phoneNumber: partner?.phoneNumber },
    })
      .then((user) => {
        setPartner(user);
      })
      .catch((err) => {
        console.log(err);
        setVerificationError(t("errors.invalidCode"));
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  // Each document with the team's decision ({ status, reason } or null), for the
  // "Vos documents" card while the account is reviewed. Never throws.
  const loadDocumentReviews = () =>
    getRequest({ method: "GET", endpoint: "drivers/documents" })
      .then((data) => data?.documents || null)
      .catch(() => null);

  const loadDocumentState = async () => {
    try {
      const data = await getRequest({
        method: "GET",
        endpoint: "drivers/documents",
      });
      const DOC_KEYS = ["profilePicture", "driverLicenseFront", "driverLicenseBack", "cabLicense"];
      DOC_KEYS.forEach((key) => {
        const doc = data.documents?.[key];
        setUploadDocument(key, {
          uri: null,
          status: doc?.s3Key ? "uploaded" : "idle",
          s3Key: doc?.s3Key || null,
        });
      });
      if (data.documentsStatus === "pending_review" || data.documentsStatus === "approved") {
        setDocumentsSubmitted(true);
      }
    } catch {
      // fail silently — show whatever is in local state
    }
  };

  const uploadDocument = async (documentType, localUri) => {
    setUploadDocument(documentType, { uri: localUri, status: "uploading", s3Key: null });
    try {
      const { url, key } = await getRequest({
        method: "POST",
        endpoint: "drivers/requestUploadUrl",
        params: { documentType },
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
        method: "PATCH",
        endpoint: `drivers/documents/${documentType}`,
        params: { s3Key: key },
      });

      setUploadDocument(documentType, { uri: localUri, status: "uploaded", s3Key: key });
    } catch {
      setUploadDocument(documentType, { uri: localUri, status: "error", s3Key: null });
    }
  };

  const submitDocuments = async (navigation) => {
    setIsLoading(true);
    try {
      await getRequest({
        method: "POST",
        endpoint: "drivers/submitDocuments",
      });
      setDocumentsSubmitted(true);
      navigation.navigate("Confirmation");
    } catch {
      setUploadError(t2("errors.crashErrorTitle"));
    } finally {
      setIsLoading(false);
    }
  };

  const saveTime = (time) =>
    getRequest({
      method: "POST",
      endpoint: "drivers/savetime",
      params: {
        time,
      },
    }).catch((err) => {
      console.log(err);
    });

  return {
    formPartner,
    formError,
    partner,
    auth,
    ridesHistory,
    partnerLoaded,
    verificationCode,
    verificationError,
    forgotPinUser,
    forgotPinError,
    isLoading,
    isTogglingStatus,
    statusToggleError,
    partnerRefreshed,
    uploadDocuments,
    documentsSubmitted,
    uploadError,
    actions: {
      savePartner,
      setFormPartner,
      setAuth,
      loginPartner,
      changeStatus,
      saveChanges,
      getRidesHistory,
      getMoreRidesHistory,
      logout,
      loadDocumentReviews,
      peekAccount,
      applyAccount,
      refresh,
      deleteAccount,
      updateLocation,
      verifyAccount,
      resend,
      setVerificationCode,
      setForgotPinUser,
      sendForgotPinVerification,
      resetPin,
      setIsLoading,
      setStatusToggleError,
      setPartnerRefreshed,
      setUploadDocuments,
      loadDocumentState,
      uploadDocument,
      submitDocuments,
      setPartner,
      saveTime,
    },
  };
}
