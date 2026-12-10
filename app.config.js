import "dotenv/config";
import critical from "./ota/critical.json";

const getBundleId = (delimiter = "-") => {
  if (process.env.EXPO_PUBLIC_ENV_NAME === "production") {
    return "com.mamdoo.app";
  }

  if (process.env.EXPO_PUBLIC_ENV_NAME === "staging") {
    return `com.mamdoo.app${delimiter}staging`;
  }

  return `com.mamdoo.app.dev`;
};

const getGoogleService = () => {
  if (process.env.EXPO_PUBLIC_ENV_NAME === "production") {
    return "./google-services-prod.json";
  }

  if (process.env.EXPO_PUBLIC_ENV_NAME === "staging") {
    return "./google-services-staging.json";
  }

  return "./google-services-dev.json";
};

const getAppName = () => {
  if (process.env.EXPO_PUBLIC_ENV_NAME === "production") {
    return "Mamdoo";
  }

  if (process.env.EXPO_PUBLIC_ENV_NAME === "staging") {
    return `Mamdoo (staging)`;
  }

  return `Mamdoo (Dev)`;
};

// One Sentry project per environment, so staging noise never mixes with prod.
const getSentryProject = () =>
  process.env.EXPO_PUBLIC_ENV_NAME === "production"
    ? "mamdoo-app-prod"
    : "mamdoo-app-staging";

module.exports = ({ config }) => ({
  ...config,
  name: getAppName(),
  plugins: [
    ...(config.plugins || []),
    [
      "@sentry/react-native/expo",
      {
        url: "https://sentry.io/",
        organization: "mamdoo",
        project: getSentryProject(),
      },
    ],
  ],
  ios: {
    ...config.ios,
    bundleIdentifier: getBundleId(),
    config: {
      googleMapsApiKey: "AIzaSyAOms3z5wGZja5MI8bZdgJ8C6ccOYaY78M",
    },
    entitlements: {
      "aps-environment": ["dev", "staging"].includes(
        process.env.EXPO_PUBLIC_ENV_NAME
      )
        ? "development"
        : "production",
    },
  },
  android: {
    ...config.android,
    package: getBundleId("_"),
    // serviceAccountKeyPath: process.env.SERVICE_ACCOUNT_KEY,
    googleServicesFile: getGoogleService(),
    config: {
      googleMaps: {
        apiKey: "AIzaSyAOms3z5wGZja5MI8bZdgJ8C6ccOYaY78M",
      },
    },
  },
  extra: {
    // Raised by `yarn eas-update --critical`: a phone running a lower number
    // installs that update right away (src/hooks/useOtaUpdate.js).
    criticalIndex: critical.criticalIndex,
    eas: {
      projectId: "d5f35f0a-c9a3-4205-b081-4273e1801997",
    },
  },
  updates: {
    url: "https://u.expo.dev/d5f35f0a-c9a3-4205-b081-4273e1801997",
  },
  // An over-the-air update only reaches store builds with the same version, so
  // every store build bumps "version" in app.json. scripts/ota.js refuses to
  // publish when native code changed without that bump.
  runtimeVersion: {
    policy: "appVersion",
  },
});
