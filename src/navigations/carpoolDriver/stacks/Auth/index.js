import React from "react";
import { createStackNavigator } from "@react-navigation/stack";
import { SignupScene, PinLoginScene, VerifyCodeScene, NewPinScene, CompleteProfileScene } from "_scenes/carpoolDriver";

const Stack = createStackNavigator();

// Signup (number) -> PinLogin for a driver with a PIN, VerifyCode (SMS) for
// anyone else. PinLogin -> "Code PIN oublié ?" -> VerifyCode -> NewPin.
// CompleteProfile only for a brand new number. Signing in stores the session and
// the root swaps away from this stack on its own.
export default function CarpoolAuthStack({ initialRouteName = "Signup" }) {
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{ headerShown: false, gestureEnabled: false }}
    >
      <Stack.Screen name="Signup" component={SignupScene} />
      <Stack.Screen name="PinLogin" component={PinLoginScene} />
      <Stack.Screen name="VerifyCode" component={VerifyCodeScene} />
      <Stack.Screen name="NewPin" component={NewPinScene} />
      <Stack.Screen name="CompleteProfile" component={CompleteProfileScene} />
    </Stack.Navigator>
  );
}
