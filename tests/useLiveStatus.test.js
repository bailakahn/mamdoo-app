// Waiting screens re-check on opening, on any notification and every 30 s while
// visible; nothing runs once the app goes to the background.
import React from "react";
import renderer, { act } from "react-test-renderer";
import { AppState } from "react-native";

const mockListeners = { notification: null, appState: null };
jest.mock("expo-notifications", () => ({
  addNotificationReceivedListener: (fn) => {
    mockListeners.notification = fn;
    return { remove: () => (mockListeners.notification = null) };
  },
}));

const useLiveStatus = require("../src/hooks/useLiveStatus").default;

let calls = 0;
function Probe({ poll = true }) {
  useLiveStatus(async () => {
    calls++;
  }, { poll });
  return null;
}

beforeEach(() => {
  calls = 0;
  jest.useFakeTimers();
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, fn) => {
    mockListeners.appState = fn;
    return { remove: () => {} };
  });
  Object.defineProperty(AppState, "currentState", { value: "active", configurable: true });
});
afterEach(() => jest.useRealTimers());

test("checks on opening, on a notification and every 30 s", async () => {
  let tree;
  await act(async () => {
    tree = renderer.create(<Probe />);
  });
  expect(calls).toBe(1);
  await act(async () => mockListeners.notification());
  expect(calls).toBe(2);
  await act(async () => jest.advanceTimersByTime(30000));
  expect(calls).toBe(3);
  tree.unmount();
});

test("stops in the background and checks again on return", async () => {
  let tree;
  await act(async () => {
    tree = renderer.create(<Probe />);
  });
  await act(async () => mockListeners.appState("background"));
  await act(async () => jest.advanceTimersByTime(90000));
  expect(calls).toBe(1);
  await act(async () => mockListeners.appState("active"));
  expect(calls).toBe(2);
  tree.unmount();
});

test("without poll, no timer", async () => {
  let tree;
  await act(async () => {
    tree = renderer.create(<Probe poll={false} />);
  });
  await act(async () => jest.advanceTimersByTime(90000));
  expect(calls).toBe(1);
  tree.unmount();
});
