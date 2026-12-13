import React from "react";
import { createStackNavigator } from "@react-navigation/stack";
import { AuthPhoneScene, AuthPinScene, AuthCodeScene, AuthNewPinScene } from "_scenes/auth";
import { SignUpScene } from "_scenes/partner/auth";

const Stack = createStackNavigator();

// Phone -> Pin for an account with a PIN, SignUp -> Code for a new number.
// Pin -> "Code PIN oublié ?" -> Code -> NewPin. Signing in stores the session
// and the root swaps away from this stack on its own.
export default function AuthStack() {
  return (
    <Stack.Navigator initialRouteName="Phone" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Phone" component={AuthPhoneScene} />
      <Stack.Screen name="Pin" component={AuthPinScene} />
      <Stack.Screen name="SignUp" component={SignUpScene} />
      <Stack.Screen name="Code" component={AuthCodeScene} />
      <Stack.Screen name="NewPin" component={AuthNewPinScene} />
    </Stack.Navigator>
  );
}
