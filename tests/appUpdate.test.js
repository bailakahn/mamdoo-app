// Forced update in the app: who is blocked, who gets the soft banner, how the
// store is opened, and that a signed-in rider or driver is only blocked by the
// backend (which lets a ride in progress finish first).
import React from "react";
import renderer, { act } from "react-test-renderer";
import { AppState, Linking } from "react-native";

const mockStore = {
  main: { app: "client", settings: {}, updateRequired: false },
  auth: { user: null, partner: null, carpoolDriver: null },
  actions: {},
};
const mockRequests = [];
let mockRespond = async () => ({});
let mockInstalled = "1.2.0";
let mockStartUpdate = jest.fn(async () => true);
const mockStorage = {};
let mockAppStateListener = null;

jest.mock("_store", () => ({ useStore: () => mockStore }));
jest.mock("_api", () => ({
  useApi: () => (req) => {
    mockRequests.push(req.endpoint);
    return mockRespond(req);
  },
}));
jest.mock("expo-application", () => ({
  get nativeApplicationVersion() {
    return mockInstalled;
  },
}));
jest.mock("expo-in-app-updates", () => ({ startUpdate: (...args) => mockStartUpdate(...args) }), { virtual: true });
jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(async (key) => mockStorage[key] ?? null),
  setItem: jest.fn(async (key, value) => {
    mockStorage[key] = value;
  }),
}));

const { updateStatus, softPromptDue, startAppUpdate, SOFT_PROMPT_STORAGE_KEY, FOREGROUND_CHECK_INTERVAL_MS } = require("_utils/appUpdate");
const useAppUpdate = require("../src/hooks/useAppUpdate").default;

let result;
function Probe() {
  result = useAppUpdate();
  return null;
}
const mount = async () => {
  await act(async () => {
    renderer.create(<Probe />);
  });
};

beforeEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  mockStore.main ={ app: "client", settings: {}, updateRequired: false };
  mockStore.auth = { user: null, partner: null, carpoolDriver: null };
  mockStore.actions = {
    setUpdateRequired: jest.fn((value) => (mockStore.main.updateRequired = value)),
    setSettings: jest.fn((value) => (mockStore.main.settings = value)),
  };
  mockRequests.length = 0;
  mockRespond = async () => ({});
  mockInstalled = "1.2.0";
  mockStartUpdate = jest.fn(async () => true);
  for (const key of Object.keys(mockStorage)) delete mockStorage[key];
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, fn) => {
    mockAppStateListener = fn;
    return { remove: () => {} };
  });
});

describe("version status", () => {
  test("reads the new per-platform rule, or the old single minimum", () => {
    expect(updateStatus("1.2.0", { appUpdate: { minimum: "1.3.0", recommended: "1.3.0" } })).toBe("required");
    expect(updateStatus("1.2.0", { appUpdate: { minimum: "1.1.0", recommended: "1.3.0" } })).toBe("recommended");
    expect(updateStatus("1.3.0", { appUpdate: { minimum: "1.1.0", recommended: "1.3.0" } })).toBe("ok");
    expect(updateStatus("1.2.0", { minimumCompatibleVersion: "1.10.0" })).toBe("required");
    expect(updateStatus("1.2.0", {})).toBe("ok");
    expect(updateStatus("1.2.0", { error: true })).toBe("ok");
  });

  test("the soft banner comes back once a day at most", () => {
    const now = Date.now();
    expect(softPromptDue(null, now)).toBe(true);
    expect(softPromptDue(String(now - 60 * 60 * 1000), now)).toBe(false);
    expect(softPromptDue(String(now - 25 * 60 * 60 * 1000), now)).toBe(true);
  });
});

describe("opening the update", () => {
  test("Android uses Google Play's in-app update, immediate only", async () => {
    await expect(startAppUpdate("android")).resolves.toBe("inApp");
    expect(mockStartUpdate).toHaveBeenCalledWith(true);
  });

  test("Android falls back to the Play Store page when the in-app update can't start", async () => {
    mockStartUpdate = jest.fn(async () => {
      throw new Error("Cannot find native module 'ExpoInAppUpdates'");
    });
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    await expect(startAppUpdate("android")).resolves.toBe("store");
    expect(open).toHaveBeenCalledWith("market://details?id=com.mamdoo.app");
  });

  test("iOS opens the App Store, then the web link if that fails", async () => {
    const open = jest.spyOn(Linking, "openURL").mockRejectedValueOnce(new Error("no")).mockResolvedValue(true);
    await expect(startAppUpdate("ios")).resolves.toBe("store");
    expect(open.mock.calls.map(([url]) => url)).toEqual([
      "itms-apps://apps.apple.com/app/id1608293063",
      "https://apps.apple.com/app/id1608293063",
    ]);
    expect(mockStartUpdate).not.toHaveBeenCalled();
  });

  test("says so when no store can be opened", async () => {
    jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("no"));
    await expect(startAppUpdate("ios")).resolves.toBe("failed");
  });
});

describe("the app's update check", () => {
  test("not signed in and below the minimum: blocked straight away", async () => {
    mockStore.main.settings = { appUpdate: { minimum: "1.3.0", recommended: "1.3.0" } };
    await mount();
    expect(result.blocking).toBe(true);
    expect(mockRequests).toEqual([]);
  });

  test("signed in and below the minimum: the backend decides, nothing blocks meanwhile", async () => {
    mockStore.main.settings = { appUpdate: { minimum: "1.3.0", recommended: "1.3.0" } };
    mockStore.auth.user = { accessToken: "token" };
    mockRespond = async () => ({ success: true, updateAfterRide: true });
    await mount();
    expect(mockRequests).toEqual(["app/checkversion"]);
    expect(result.blocking).toBe(false);
    expect(result.softPrompt).toBe(false);
  });

  test("the backend's 'update required' blocks", async () => {
    mockStore.main.updateRequired = true;
    mockStore.auth.user = { accessToken: "token" };
    await mount();
    expect(result.blocking).toBe(true);
  });

  test("a recommended version shows the soft banner, and 'Later' hides it for a day", async () => {
    mockStore.main.settings = { appUpdate: { minimum: "1.0.0", recommended: "1.3.0" } };
    await mount();
    expect(result.blocking).toBe(false);
    expect(result.softPrompt).toBe(true);
    await act(async () => result.actions.dismissSoftPrompt());
    expect(result.softPrompt).toBe(false);
    expect(Number(mockStorage[SOFT_PROMPT_STORAGE_KEY])).toBeGreaterThan(0);
  });

  test("the soft banner stays hidden when put off less than a day ago", async () => {
    mockStore.main.settings = { appUpdate: { minimum: "1.0.0", recommended: "1.3.0" } };
    mockStorage[SOFT_PROMPT_STORAGE_KEY] = String(Date.now() - 60 * 1000);
    await mount();
    expect(result.softPrompt).toBe(false);
  });

  test("on return to the foreground, settings are re-read at most every 15 minutes", async () => {
    const realNow = Date.now;
    let now = realNow();
    Date.now = () => now;
    try {
      await mount();
      await act(async () => mockAppStateListener("active"));
      expect(mockRequests).toEqual([]);
      now += FOREGROUND_CHECK_INTERVAL_MS;
      mockRespond = async () => ({ appUpdate: { minimum: "1.0.0", recommended: "1.2.0" } });
      await act(async () => mockAppStateListener("active"));
      expect(mockRequests).toEqual(["app/getsettings"]);
      expect(mockStore.actions.setSettings).toHaveBeenCalled();
    } finally {
      Date.now = realNow;
    }
  });

  test("a failed settings check keeps the settings the app already has", async () => {
    mockStore.main.settings = { phone: "620000000" };
    const realNow = Date.now;
    let now = realNow();
    Date.now = () => now;
    try {
      await mount();
      now += FOREGROUND_CHECK_INTERVAL_MS;
      mockRespond = async () => {
        throw new Error("Network request failed");
      };
      await act(async () => mockAppStateListener("active"));
      expect(mockStore.actions.setSettings).not.toHaveBeenCalled();
    } finally {
      Date.now = realNow;
    }
  });

  test("once the version is allowed again, the block is lifted", async () => {
    mockStore.main.updateRequired = true;
    mockStore.auth.user = { accessToken: "token" };
    const realNow = Date.now;
    let now = realNow();
    Date.now = () => now;
    try {
      await mount();
      now += FOREGROUND_CHECK_INTERVAL_MS;
      mockRespond = async () => ({ appUpdate: { minimum: "1.0.0", recommended: "1.0.0" } });
      await act(async () => mockAppStateListener("active"));
      expect(mockStore.actions.setUpdateRequired).toHaveBeenCalledWith(false);
    } finally {
      Date.now = realNow;
    }
  });
});
