import { useEffect, useRef } from "react";
import { useStore } from "_store";
import { openRealtimeSocket } from "_utils/realtimeSocket";

// Rider-side counterpart to hooks/carpoolDriver/useCarpoolProxy — see that file
// for why this is carpool's own connection rather than reusing useProxy (that
// one only lives while the ride-hailing Home screen is mounted, never true
// during a carpool trip).
export default function useCarpoolProxy({ userId, onTripUpdated, onTripLocation }) {
  const { auth } = useStore();
  const socketRef = useRef(null);
  const tokenRef = useRef(auth.user?.accessToken);
  tokenRef.current = auth.user?.accessToken;
  const handlers = useRef({ onTripUpdated, onTripLocation });
  handlers.current = { onTripUpdated, onTripLocation };

  useEffect(() => {
    if (!userId) return;

    const { socket, close } = openRealtimeSocket({ app: "client", getToken: () => tokenRef.current });
    socketRef.current = socket;

    socket.on("CARPOOL_TRIP_UPDATED", (data) => handlers.current.onTripUpdated?.(data));
    // The car's live position, sent by the proxy only to riders booked on the trip.
    socket.on("TRIP_LOCATION", (data) => handlers.current.onTripLocation?.(data));

    return close;
  }, [userId]);
}
