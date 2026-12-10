// Over-the-air updates: which update is critical, the headers sent to the API,
// and the publish guards in scripts/ota.js.
const mockUpdates = { isEnabled: true, updateId: null, isEmbeddedLaunch: false, createdAt: null };
jest.mock("expo-updates", () => ({
  get isEnabled() { return mockUpdates.isEnabled; },
  get updateId() { return mockUpdates.updateId; },
  get isEmbeddedLaunch() { return mockUpdates.isEmbeddedLaunch; },
  get createdAt() { return mockUpdates.createdAt; },
}));
jest.mock("expo-constants", () => ({ expoConfig: { extra: { criticalIndex: 2 } } }));

const { criticalIndexOf, isCriticalUpdate, otaHeaders, withTimeout } = require("_utils/otaUpdate");
const { parseArgs, profileEnv, publishProblems, recordProblem, easUpdateArgs } = require("../scripts/ota");

const manifest = (criticalIndex) => ({ extra: { expoClient: { extra: { criticalIndex } } } });

describe("critical updates", () => {
  test("an available update is critical only when its index is above the running one", () => {
    expect(isCriticalUpdate({ isAvailable: true, manifest: manifest(3) })).toBe(true);
    expect(isCriticalUpdate({ isAvailable: true, manifest: manifest(2) })).toBe(false);
    expect(isCriticalUpdate({ isAvailable: false, manifest: manifest(9) })).toBe(false);
    expect(isCriticalUpdate(null)).toBe(false);
  });

  test("a manifest without an index counts as 0", () => {
    expect(criticalIndexOf({})).toBe(0);
    expect(criticalIndexOf(manifest("5"))).toBe(0);
  });

  test("a slow check gives up without blocking", async () => {
    jest.useFakeTimers();
    const result = withTimeout(new Promise(() => {}), 3000);
    jest.advanceTimersByTime(3000);
    await expect(result).resolves.toBeNull();
    jest.useRealTimers();
  });
});

describe("update headers", () => {
  test("the store build's own code says embedded", () => {
    Object.assign(mockUpdates, { updateId: "abc", isEmbeddedLaunch: true });
    expect(otaHeaders()).toEqual({ "x-update-id": "embedded" });
  });

  test("a downloaded update sends its id and date", () => {
    Object.assign(mockUpdates, { updateId: "abc", isEmbeddedLaunch: false, createdAt: new Date("2026-12-09T10:00:00Z") });
    expect(otaHeaders()).toEqual({ "x-update-id": "abc", "x-update-created": "2026-12-09T10:00:00.000Z" });
  });

  test("development builds send nothing", () => {
    Object.assign(mockUpdates, { updateId: null });
    expect(otaHeaders()).toEqual({});
  });
});

describe("publish guards", () => {
  const fingerprint = { android: "a1", ios: "i1" };
  const safe = {
    args: parseArgs(["--message", "Fix the fare screen"]),
    branch: "develop",
    dirty: false,
    pushed: true,
    version: "0.0.23",
    recorded: fingerprint,
    current: fingerprint,
  };

  test("a clean, pushed commit with the same native code can be published", () => {
    expect(publishProblems(safe)).toEqual([]);
  });

  test("changed native code is refused: it would crash phones on that version", () => {
    const [problem] = publishProblems({ ...safe, current: { ...fingerprint, android: "a2" } });
    expect(problem).toMatch(/Native code changed on android/);
  });

  test("a version never recorded at a store build is refused", () => {
    expect(publishProblems({ ...safe, recorded: undefined })[0]).toMatch(/No native fingerprint recorded for 0.0.23/);
  });

  test("uncommitted, unpushed or off-branch work is refused", () => {
    expect(publishProblems({ ...safe, dirty: true, pushed: false, branch: "my-test" })).toHaveLength(3);
  });

  test("a message is required, and a critical update cannot be rolled out gradually", () => {
    expect(publishProblems({ ...safe, args: parseArgs([]) })).toHaveLength(1);
    expect(publishProblems({ ...safe, args: parseArgs(["--message", "x", "--critical", "--rollout", "10"]) })).toHaveLength(1);
    expect(publishProblems({ ...safe, args: parseArgs(["--message", "x", "--rollout", "150"]) })).toHaveLength(1);
  });

  test("recording again is fine unless native code changed under the same version", () => {
    expect(recordProblem({ version: "0.0.23", recorded: fingerprint, current: fingerprint })).toBeNull();
    expect(recordProblem({ version: "0.0.23", recorded: undefined, current: fingerprint })).toBeNull();
    expect(recordProblem({ version: "0.0.23", recorded: fingerprint, current: { ...fingerprint, ios: "i2" } })).toMatch(/Bump/);
  });

  test("the update is built with the profile's own backend, never the local .env", () => {
    const eas = require("../eas.json");
    const { channel, env } = profileEnv(eas, "production");
    expect(channel).toBe("production");
    expect(env.EXPO_PUBLIC_PROVIDER_URL).toBe("https://prod-mamdoo-provider.herokuapp.com/");
    expect(() => profileEnv(eas, "development")).toThrow();
  });

  test("a partial rollout passes its percentage to eas", () => {
    expect(easUpdateArgs({ channel: "production", message: "m", rollout: 10 })).toEqual(
      expect.arrayContaining(["--channel", "production", "--rollout-percentage", "10", "--clear-cache"])
    );
    expect(easUpdateArgs({ channel: "production", message: "m", rollout: null })).not.toContain("--rollout-percentage");
  });
});
