// The shared SMS code step (rider, ride driver and carpool driver sign-in):
// submits on the 4th digit, shows the reason a code was refused, and locks
// "resend" for 30 seconds.
import React from "react";
import renderer, { act } from "react-test-renderer";

const mockState = { verifyError: null, resends: 0 };

jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock("_molecules", () => ({ StepHeader: () => null }));
jest.mock("../src/components/organisms/FormScreen", () => {
  const React = require("react");
  const { View } = require("react-native");
  const FormScreen = ({ header, children, footer }) => React.createElement(View, null, header, children, footer);
  FormScreen.footerButtonProps = {};
  return { __esModule: true, default: FormScreen, footerButtonProps: {} };
});
jest.mock("_atoms", () => {
  const { Text, TextInput } = require("react-native");
  return {
    Button: ({ children, onPress, disabled }) =>
      require("react").createElement(Text, { onPress: disabled ? undefined : onPress, testID: "btn" }, children),
    OtpInput: ({ value, onChange }) => require("react").createElement(TextInput, { value, onChangeText: onChange }),
  };
});

const CodeStep = require("../src/components/organisms/auth/CodeStep").default;

const labels = {
  title: "title",
  subtitle: "subtitle",
  continue: "continue",
  resend: "resend",
  resendIn: (s) => `resendIn ${s}`,
  resent: "resent",
  changeNumber: "change",
};

const render = async () => {
  let tree;
  await act(async () => {
    tree = renderer.create(
      <CodeStep
        labels={labels}
        onVerify={async () => mockState.verifyError}
        onResend={async () => {
          mockState.resends++;
          return { resendAfterSeconds: 30 };
        }}
      />
    );
  });
  return tree;
};
const button = (tree, startsWith) =>
  tree.root.findAll((n) => n.props.testID === "btn" && String(n.props.children).startsWith(startsWith))[0];

test("a refused code shows the reason the caller gives", async () => {
  mockState.verifyError = "Ce code a expiré";
  const tree = await render();
  const input = tree.root.findAll((n) => n.props.onChangeText)[0];
  // The fourth digit submits on its own; no extra tap needed.
  await act(async () => input.props.onChangeText("1234"));
  expect(JSON.stringify(tree.toJSON())).toContain("Ce code a expiré");
  tree.unmount();
});

test("resend is locked for 30 seconds, then sends a new code", async () => {
  jest.useFakeTimers();
  mockState.resends = 0;
  const tree = await render();
  expect(button(tree, "resendIn").props.onPress).toBeUndefined();
  for (let i = 0; i < 30; i++) await act(async () => jest.advanceTimersByTime(1000));
  await act(async () => button(tree, "resend").props.onPress());
  expect(mockState.resends).toBe(1);
  expect(JSON.stringify(tree.toJSON())).toContain("resent");
  tree.unmount();
  jest.useRealTimers();
});
