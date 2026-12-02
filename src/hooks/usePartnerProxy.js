import { useEffect, useRef } from "react";
import { useNavigation } from "@react-navigation/native";
import usePartner from "./usePartner";
import { useStore } from "_store";
import types from "_store/types";
import { openRealtimeSocket } from "_utils/realtimeSocket";

const socketEvents = [
  "NEW_REQUEST",
  "RESET_REQUEST",
  "CANCEL_REQUEST",
  "ONLINE_STATUS_CHANGE",
  "QUEUE_RIDE_STARTED",
  "QUEUED_RIDE_CANCELED",
];

export default function usePartnerProxy() {
  const { dispatch } = useStore();
  const navigation = useNavigation();
  const partner = usePartner();
  const socketRef = useRef(null);
  const tokenRef = useRef(partner.partner?.accessToken);
  tokenRef.current = partner.partner?.accessToken;

  const emitLocation = (payload) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("DRIVER_LOCATION", payload);
    }
  };

  useEffect(() => {
    const { socket, close } = openRealtimeSocket({ app: "partner", getToken: () => tokenRef.current });
    socketRef.current = socket;

    socketEvents.forEach((event) => {
      socket.on(event, (data) => {
        if (event === "CANCEL_REQUEST") {
          dispatch({ type: event });
          dispatch({ type: types.SET_RIDE_CANCELED, canceled: true });
          navigation.navigate("Home");
          return;
        }

        if (event === "QUEUE_RIDE_STARTED") {
          // Queued ride activated — driver will handle via onEndRide response.
          // This fires as a fallback for reconnect scenarios.
          dispatch({ type: types.SET_DRIVER_HAS_QUEUED_RIDE, value: false });
          return;
        }

        if (event === "QUEUED_RIDE_CANCELED") {
          dispatch({ type: types.QUEUED_RIDE_CANCELED });
          return;
        }

        dispatch({ type: event, data });
      });
    });

    return close;
  }, []);

  return { emitLocation };
}
