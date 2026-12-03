import { EventEmitter } from "events";

const mockSockets = [];
jest.mock("socket.io-client", () => {
  const { EventEmitter: Emitter } = jest.requireActual("events");
  return jest.fn((url, options) => {
    const socket = new Emitter();
    socket.url = url;
    socket.options = options;
    socket.connected = false;
    socket.active = false;
    socket.connect = jest.fn(() => {
      socket.connectCalls = (socket.connectCalls || 0) + 1;
    });
    socket.disconnect = jest.fn(() => {
      socket.connected = false;
    });
    mockSockets.push(socket);
    return socket;
  });
});

const mockAppState = new EventEmitter();
jest.mock("react-native", () => ({
  Platform: { OS: "android" },
  AppState: {
    addEventListener: (event, handler) => {
      mockAppState.on(event, handler);
      return { remove: () => mockAppState.off(event, handler) };
    },
  },
}));
jest.mock("expo-application", () => ({ nativeApplicationVersion: "3.0.0" }));

process.env.EXPO_PUBLIC_PROVIDER_URL = "https://provider.example/";

const { openRealtimeSocket } = require("_utils/realtimeSocket");

const authOf = (socket) =>
  new Promise((resolve) => {
    socket.options.auth(resolve);
  });

beforeEach(() => {
  jest.useFakeTimers();
  mockSockets.length = 0;
  mockAppState.removeAllListeners();
});
afterEach(() => jest.useRealTimers());

describe("openRealtimeSocket", () => {
  it("connects to the backend and signs in with the current token, app and version", async () => {
    let token = "first";
    const { socket } = openRealtimeSocket({ app: "partner", getToken: () => token });
    expect(socket.url).toBe("https://provider.example/");
    expect(await authOf(socket)).toEqual({ token: "first", app: "partner", version: "3.0.0", platform: "android" });
    token = "refreshed";
    expect((await authOf(socket)).token).toBe("refreshed");
  });

  it("never announces its own user id", () => {
    const { socket } = openRealtimeSocket({ app: "client", getToken: () => "t" });
    const emit = jest.spyOn(socket, "emit");
    socket.emit("connect");
    expect(emit.mock.calls.map(([event]) => event)).toEqual(["connect"]);
  });

  it("retries a refusal it can recover from, more and more slowly, and resets after connecting", () => {
    const { socket } = openRealtimeSocket({ app: "client", getToken: () => "t" });
    socket.emit("connect_error", new Error("unavailable"));
    jest.advanceTimersByTime(2999);
    expect(socket.connect).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(socket.connect).toHaveBeenCalledTimes(1);

    socket.emit("connect_error", new Error("unavailable"));
    jest.advanceTimersByTime(5999);
    expect(socket.connect).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(1);
    expect(socket.connect).toHaveBeenCalledTimes(2);

    socket.emit("connect");
    socket.emit("connect_error", new Error("unauthorized"));
    jest.advanceTimersByTime(3000);
    expect(socket.connect).toHaveBeenCalledTimes(3);
  });

  it("waits at most 30 seconds between retries", () => {
    const { socket } = openRealtimeSocket({ app: "client", getToken: () => "t" });
    for (let i = 0; i < 8; i++) {
      socket.emit("connect_error", new Error("unavailable"));
      jest.advanceTimersByTime(30000);
    }
    expect(socket.connect).toHaveBeenCalledTimes(8);
  });

  it("does not retry an old app version or a blocked account", () => {
    const { socket } = openRealtimeSocket({ app: "client", getToken: () => "t" });
    socket.emit("connect_error", new Error("updateRequired"));
    socket.emit("connect_error", new Error("incompatibleAppVersion"));
    socket.emit("connect_error", new Error("userBlocked"));
    jest.advanceTimersByTime(60000);
    expect(socket.connect).not.toHaveBeenCalled();
  });

  it("leaves lost connections to socket.io's own reconnection", () => {
    const { socket } = openRealtimeSocket({ app: "client", getToken: () => "t" });
    socket.active = true;
    socket.emit("connect_error", new Error("xhr poll error"));
    jest.advanceTimersByTime(60000);
    expect(socket.connect).not.toHaveBeenCalled();
  });

  it("reconnects when the app comes back to the foreground", () => {
    const { socket } = openRealtimeSocket({ app: "client", getToken: () => "t" });
    mockAppState.emit("change", "active");
    expect(socket.connect).toHaveBeenCalledTimes(1);
    socket.connected = true;
    mockAppState.emit("change", "active");
    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it("closing stops everything", () => {
    const { socket, close } = openRealtimeSocket({ app: "client", getToken: () => "t" });
    socket.emit("connect_error", new Error("unavailable"));
    close();
    jest.advanceTimersByTime(60000);
    mockAppState.emit("change", "active");
    expect(socket.connect).not.toHaveBeenCalled();
    expect(socket.disconnect).toHaveBeenCalled();
  });
});
