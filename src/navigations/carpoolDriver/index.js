import React, { useEffect, useRef, useState } from "react";
import { useCarpoolAuth, useCarpool } from "_hooks/carpoolDriver";
import { useNotifications, useCarpoolOnboarding, useLiveStatus } from "_hooks";
import { GoodNews } from "_organisms";
import { t2 } from "_utils/lang";
import { OnboardingScene, WaitlistScene } from "_scenes/carpoolDriver";
import { LoadingV2 } from "_atoms";
import AuthStack from "./stacks/Auth";
import HomeTabs from "./stacks/Home";

// Three states, not the ride driver app's five (Auth/Verification/Upload/
// Pending/Home): a session either does not exist, is not fully set up yet, or
// is — everything past that (car, documents, ops approval, first template) is
// the Home tab's own onboarding checklist, not a separate tree to gate on here.
//
// No location-permission gate, unlike the ride root: a covoiturage driver does
// not need to be trackable in the background the way an online ride driver
// does. Day-of GPS, if this ever needs it, belongs to the day-of screen itself,
// requested in context — not the app's entire covoiturage session.
export default function CarpoolDriverRoot() {
  const carpoolAuth = useCarpoolAuth();
  const onboarding = useCarpoolOnboarding();
  useNotifications();

  useEffect(() => {
    if (!carpoolAuth.carpoolDriverLoaded) return;
    if (!carpoolAuth.carpoolDriver?.accessToken) {
      // Nothing to refresh yet — this is what unblocks rendering below.
      return;
    }
    carpoolAuth.actions.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carpoolAuth.carpoolDriverLoaded]);

  useEffect(() => {
    carpoolAuth.actions.loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!carpoolAuth.carpoolDriverLoaded) return <LoadingV2 />;

  // First opening on this phone: explain carpooling before sign-up or the home.
  // Finishing marks it seen in the store, which re-renders this root onwards.
  if (!onboarding.driverSeen) return <OnboardingScene onDone={() => {}} />;

  const session = carpoolAuth.carpoolDriver;
  const isComplete = !!session?.accessToken && !!session?.verified && !session?.needsProfile;

  if (isComplete) return <PilotGate />;

  // A session is only stored once signed in (verified). An unverified one can
  // only be left over from the old sign-in, which stored it before the code:
  // start again from the number.
  const initialRouteName = session?.accessToken && session?.verified ? "CompleteProfile" : "Signup";

  return <AuthStack initialRouteName={initialRouteName} />;
}

// During the pilot only approved drivers reach the home; the others see the
// waitlist, which watches for the decision (useLiveStatus): on opening, on
// return to the app, when a notification arrives, and every 30 s while visible.
// An approval that arrives while waiting is announced (GoodNews) before the home.
function PilotGate() {
  const carpool = useCarpool();
  const [status, setStatus] = useState(null);
  const [celebrate, setCelebrate] = useState(false);
  const statusRef = useRef(null);

  const apply = (next) => {
    if (next === "approved" && statusRef.current && statusRef.current !== "approved") setCelebrate(true);
    statusRef.current = next;
    setStatus(next);
  };

  const live = useLiveStatus(() => carpool.actions.loadAccess().then(apply), { enabled: status !== "approved" });

  if (status === null) return <LoadingV2 />;
  if (celebrate) {
    return (
      <GoodNews
        title={t2("carpoolDriver.accessOpenTitle")}
        body={t2("carpoolDriver.accessOpenBody")}
        action={t2("carpoolDriver.accessOpenAction")}
        onContinue={() => setCelebrate(false)}
      />
    );
  }
  if (status !== "approved") {
    return <WaitlistScene status={status} onStatus={apply} refreshing={live.refreshing} onRefresh={live.refresh} checkedAt={live.checkedAt} />;
  }
  return <HomeTabs />;
}
