import React from "react";
import renderer, { act } from "react-test-renderer";

const mockState = { referral: null, applyResult: { ok: true } };

jest.mock("_hooks", () => ({
  useReferral: () => ({
    referral: mockState.referral,
    isLoading: false,
    actions: { load: async () => {}, applyCode: async () => mockState.applyResult },
  }),
  useLiveStatus: () => ({ refreshing: false, refresh: async () => {}, checkedAt: null }),
}));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 }),
  SafeAreaView: ({ children }) => children,
}));
jest.mock("_molecules", () => {
  const { Text } = require("react-native");
  const { TextInput } = require("react-native");
  return {
    StepHeader: ({ title }) => require("react").createElement(Text, null, title),
    FormField: ({ error, hint, label, ...props }) =>
      require("react").createElement(
        require("react-native").View,
        null,
        require("react").createElement(TextInput, props),
        error ? require("react").createElement(Text, null, error) : null
      ),
  };
});
jest.mock("_atoms", () => {
  const { Text } = require("react-native");
  return { Button: ({ children, onPress }) => require("react").createElement(Text, { onPress }, children) };
});
jest.mock("_utils/lang", () => ({ t2: (key, params) => (params ? `${key} ${JSON.stringify(params)}` : key) }));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const ReferralScreen = require("../src/components/organisms/ReferralScreen").default;

const render = async () => {
  let tree;
  await act(async () => {
    tree = renderer.create(<ReferralScreen navigation={{ goBack: jest.fn() }} />);
  });
  return tree;
};
// The pull-to-refresh element in the scroll view props is not text; skip it.
const textOf = (tree) => JSON.stringify(tree.toJSON(), (key, value) => (key === "refreshControl" ? undefined : value));

test("shows the person's code, and the field to enter one while the account is new", async () => {
  mockState.referral = { code: "AWA4821", shareUrl: "https://www.mamdoo.com/r/AWA4821", canApplyCode: true, appliedCode: null, windowDays: 7 };
  const text = textOf(await render());
  expect(text).toContain("AWA4821");
  expect(text).toContain("referral.haveCode");
  expect(text).toContain('referral.haveCodeHint {\\"days\\":7}');
});

test("once a code was used, says which one instead of offering the field", async () => {
  mockState.referral = { code: "AWA4821", shareUrl: "u", canApplyCode: false, appliedCode: "C-MDIALLO", windowDays: 7 };
  const text = textOf(await render());
  expect(text).toContain('referral.applied {\\"code\\":\\"C-MDIALLO\\"}');
  expect(text).not.toContain("referral.haveCode\"");
});

test("a refused code shows why", async () => {
  mockState.referral = { code: "AWA4821", shareUrl: "u", canApplyCode: true, appliedCode: null, windowDays: 7 };
  mockState.applyResult = { ok: false, code: "errors.referralOwnCode" };
  const tree = await render();
  const input = tree.root.findAll((n) => n.props.label === "referral.codeLabel")[0];
  await act(async () => input.props.onChangeText("awa4821"));
  const apply = tree.root.findAll((n) => n.props.children === "referral.apply" && n.props.onPress)[0];
  await act(async () => apply.props.onPress());
  expect(textOf(tree)).toContain("referral.errorOwnCode");
});
