// Background location: tasks of an app not in use are stopped, carpool tasks
// stop once their trip's end time has passed, live ones keep running.
const mockRunning = new Set();
const mockStore = {};

jest.mock("expo-location", () => ({
  hasStartedLocationUpdatesAsync: async (task) => mockRunning.has(task),
  startLocationUpdatesAsync: async (task) => {
    mockRunning.add(task);
  },
  stopLocationUpdatesAsync: async (task) => {
    mockRunning.delete(task);
  },
}));
jest.mock("@react-native-async-storage/async-storage", () => ({
  setItem: async (k, v) => {
    mockStore[k] = v;
  },
  getItem: async (k) => mockStore[k] ?? null,
  removeItem: async (k) => {
    delete mockStore[k];
  },
}));

const { TASKS, startTask, sweep, liveContextOrStop, isRunning } = require("../src/utils/backgroundLocation");

const hourFromNow = (h) => new Date(Date.now() + h * 3600000).toISOString();

beforeEach(() => {
  mockRunning.clear();
  for (const k of Object.keys(mockStore)) delete mockStore[k];
});

test("switching to the rider app stops the ride driver's and the carpool driver's GPS", async () => {
  await startTask(TASKS.RIDE_DRIVER, {});
  await startTask(TASKS.CARPOOL_DRIVER, {}, { tripId: "t1", until: hourFromNow(2) });
  await sweep("client");
  expect(await isRunning(TASKS.RIDE_DRIVER)).toBe(false);
  expect(await isRunning(TASKS.CARPOOL_DRIVER)).toBe(false);
});

test("the ride driver's task is kept in the ride driver app (its own online rule decides)", async () => {
  await startTask(TASKS.RIDE_DRIVER, {});
  await sweep("partner");
  expect(await isRunning(TASKS.RIDE_DRIVER)).toBe(true);
});

test("a carpool task whose trip is over stops; a live one is kept", async () => {
  await startTask(TASKS.CARPOOL_RIDER, {}, { tripId: "t1", until: hourFromNow(-1) });
  await sweep("client");
  expect(await isRunning(TASKS.CARPOOL_RIDER)).toBe(false);

  await startTask(TASKS.CARPOOL_RIDER, {}, { tripId: "t2", until: hourFromNow(3) });
  await sweep("client");
  expect(await isRunning(TASKS.CARPOOL_RIDER)).toBe(true);
});

test("a carpool task with no stored trip (e.g. started by an older version) stops itself", async () => {
  mockRunning.add(TASKS.CARPOOL_DRIVER);
  expect(await liveContextOrStop(TASKS.CARPOOL_DRIVER)).toBe(null);
  expect(await isRunning(TASKS.CARPOOL_DRIVER)).toBe(false);
});
