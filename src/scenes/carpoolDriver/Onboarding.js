import React from "react";
import { CarpoolOnboarding, DriverOnboardingScenes as Scenes } from "_organisms";
import { useCarpoolOnboarding, useApp } from "_hooks";
import { t2 } from "_utils/lang";

const SLIDES = [
  { key: "share", Scene: Scenes.DriverShareScene },
  { key: "setup", Scene: Scenes.DriverSetupScene },
  { key: "evening", Scene: Scenes.DriverEveningScene },
  { key: "day", Scene: Scenes.DriverDayScene },
  { key: "after", Scene: Scenes.DriverAfterScene },
];

// Texts about who sets the price have a "…Fixed" version for when driver
// pricing is switched off and Mamdoo's price applies to every trip.
const PRICE_KEYS = ["onbDriverBody1", "onbPriceAndCommission"];
const translator = (pricingEnabled) => (key) =>
  t2(`carpoolDriver.${!pricingEnabled && PRICE_KEYS.includes(key) ? `${key}Fixed` : key}`);

// Shown on first opening of the carpool driver space (before sign-up), and again
// from Account > How it works. `onDone` is given by the root on first opening;
// from Account it is a screen and goes back.
export default function CarpoolDriverOnboarding({ navigation, onDone }) {
  const onboarding = useCarpoolOnboarding();
  const app = useApp();
  const tr = translator(app.settings?.carpoolDriverPricingEnabled === true);

  const slides = SLIDES.map((slide, i) => ({
    ...slide,
    title: tr(`onbDriverTitle${i + 1}`),
    body: tr(`onbDriverBody${i + 1}`),
    sceneLabel: tr(`onbDriverScene${i + 1}`),
  }));

  const finish = () => {
    onboarding.markSeen("driver");
    if (onDone) onDone();
    else navigation.goBack();
  };

  return (
    <CarpoolOnboarding
      slides={slides}
      tr={tr}
      skipLabel={tr("onbSkip")}
      nextLabel={tr("onbNext")}
      doneLabel={onDone ? tr("onbStartDriver") : tr("onbDone")}
      onDone={finish}
    />
  );
}
