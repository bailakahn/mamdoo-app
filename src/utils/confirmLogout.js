import { Alert } from "react-native";

// Every "Se déconnecter" in the three apps asks first, with the same words.
// `tr` is the app's text function (t for riders, t2 for drivers).
export const confirmLogout = (tr, onConfirm) =>
  Alert.alert(tr("account.logout"), tr("account.logoutBody"), [
    { text: tr("account.logoutCancel"), style: "cancel" },
    { text: tr("account.logout"), style: "destructive", onPress: onConfirm },
  ]);
