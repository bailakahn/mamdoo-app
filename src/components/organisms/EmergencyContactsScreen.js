import React, { useState, useEffect } from "react";
import { View, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from "react-native";
import { Text, useTheme } from "react-native-paper";
import Icon from "@expo/vector-icons/MaterialIcons";
import { Button } from "_atoms";
import { StepHeader, FormField, PhoneInput } from "_molecules";
import { useEmergencyContacts } from "_hooks";
import { Spacing, Typography } from "_styles";
import { t2 } from "_utils/lang";
import FormScreen, { footerButtonProps } from "./FormScreen";


const { space, layout } = Spacing;
const MAX_CONTACTS = 3;

const blank = () => ({ name: "", phoneNumber: "", relationship: "" });

// The people Mamdoo alerts when the SOS button is used. Registered as a screen in
// the rider, ride-driver and carpool-driver navigators, like SosButton, which
// points back here when no contact is saved.
export default function EmergencyContactsScreen({ navigation }) {
  const { colors } = useTheme();
  const emergency = useEmergencyContacts();

  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    emergency.actions.load().then((list) => {
      setContacts(
        list && list.length
          ? list.map((c) => ({ name: c.name, phoneNumber: c.phoneNumber, relationship: c.relationship || "" }))
          : [blank()]
      );
      setLoading(false);
    });
  }, []);

  const update = (index, patch) => setContacts((cs) => cs.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  const addContact = () => setContacts((cs) => (cs.length < MAX_CONTACTS ? [...cs, blank()] : cs));
  const removeContact = (index) => setContacts((cs) => cs.filter((_, i) => i !== index));

  // Every row is either fully filled in or fully empty (empty rows are dropped):
  // a contact without a phone number is not something an SOS could reach.
  const nonEmpty = contacts.filter((c) => c.name.trim() || c.phoneNumber.trim());
  // Saving an empty list is allowed: it is how someone removes their last contact.
  const canSave = nonEmpty.every((c) => c.name.trim().length > 0 && /^\d{9}$/.test(c.phoneNumber.trim()));

  const onSave = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    const result = await emergency.actions.save(
      nonEmpty.map((c) => ({
        name: c.name.trim(),
        phoneNumber: c.phoneNumber.trim(),
        relationship: c.relationship.trim() || undefined,
      }))
    );
    setSaving(false);
    if (!result?.success) {
      Alert.alert(t2("emergencyContacts.title"), t2("emergencyContacts.saveFailed"));
      return;
    }
    Alert.alert(t2("emergencyContacts.title"), t2("emergencyContacts.saved"), [
      { text: t2("emergencyContacts.ok"), onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <FormScreen
      header={
        <StepHeader
          title={t2("emergencyContacts.title")}
          subtitle={t2("emergencyContacts.subtitle")}
          onBack={() => navigation.goBack()}
        />
      }
      footer={
        loading ? null : (
          <Button {...footerButtonProps} onPress={onSave} disabled={!canSave || saving} loading={saving}>
            {t2("emergencyContacts.save")}
          </Button>
        )
      }
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <>
          {contacts.map((contact, index) => {
            const phoneError =
              contact.phoneNumber.length > 0 && contact.phoneNumber.length !== 9
                ? t2("emergencyContacts.phoneInvalid")
                : null;
            return (
              <View key={index} style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                <View style={styles.cardHeader}>
                  <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>
                    {t2("emergencyContacts.contactNumber", { number: index + 1 })}
                  </Text>
                  {contacts.length > 1 && (
                    <TouchableOpacity
                      onPress={() => removeContact(index)}
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                      accessibilityRole="button"
                      accessibilityLabel={t2("emergencyContacts.remove")}
                    >
                      <Icon name="delete-outline" size={22} color={colors.error} />
                    </TouchableOpacity>
                  )}
                </View>

                <FormField
                  label={t2("emergencyContacts.name")}
                  value={contact.name}
                  onChangeText={(v) => update(index, { name: v })}
                  autoCapitalize="words"
                />
                <PhoneInput
                  value={contact.phoneNumber}
                  onChangeText={(v) => update(index, { phoneNumber: v })}
                  placeholder={t2("emergencyContacts.phoneNumber")}
                  error={!!phoneError}
                />
                {!!phoneError && <Text style={[styles.fieldError, { color: colors.error }]}>{phoneError}</Text>}
                <FormField
                  label={t2("emergencyContacts.relationship")}
                  value={contact.relationship}
                  onChangeText={(v) => update(index, { relationship: v })}
                  style={styles.lastField}
                />
              </View>
            );
          })}

          {contacts.length < MAX_CONTACTS && (
            <TouchableOpacity onPress={addContact} accessibilityRole="button" style={styles.addRow}>
              <Icon name="add-circle-outline" size={22} color={colors.primary} />
              <Text style={[styles.addText, { color: colors.primary }]}>{t2("emergencyContacts.addAnother")}</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: space.xxxl },
  card: { borderWidth: 1, borderRadius: layout.radius, padding: layout.cardPadding, marginBottom: layout.itemGap },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: space.md },
  cardLabel: { ...Typography.text.caption, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase" },
  fieldError: { ...Typography.text.caption, marginTop: space.xs },
  lastField: { marginTop: space.lg, marginBottom: 0 },
  addRow: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: layout.minTapTarget },
  addText: { ...Typography.text.bodySmall, fontWeight: "600" },
});
