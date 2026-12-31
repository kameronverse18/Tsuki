import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTSUKITheme } from "./theme";

const ALLOWED_PREFIXES = ["tsuki.", "tsuki-"];
const PRIVATE_PARTS = ["token", "secret", "password", "clientid", "oauth"];

function isBackupKey(key: string) {
  const lower = key.toLowerCase();
  return ALLOWED_PREFIXES.some((prefix) => lower.startsWith(prefix)) && !PRIVATE_PARTS.some((part) => lower.includes(part));
}

export default function BackupScreen() {
  const { theme } = useTSUKITheme();
  const [backupText, setBackupText] = useState("");
  const [busy, setBusy] = useState(false);

  const exportBackup = async () => {
    setBusy(true);
    try {
      const keys = (await AsyncStorage.getAllKeys()).filter(isBackupKey);
      const entries = await AsyncStorage.multiGet(keys);
      const payload = { format: "tsuki-backup", version: 1, createdAt: new Date().toISOString(), data: Object.fromEntries(entries.filter((entry): entry is [string, string] => entry[1] !== null)) };
      const json = JSON.stringify(payload, null, 2);
      setBackupText(json);
      await Share.share({ title: "TSUKI backup", message: json });
    } catch { Alert.alert("Backup failed", "TSUKI could not create the backup."); }
    finally { setBusy(false); }
  };

  const restoreBackup = () => {
    let parsed: any;
    try { parsed = JSON.parse(backupText); } catch { Alert.alert("Invalid backup", "Paste a valid TSUKI backup JSON first."); return; }
    if (parsed?.format !== "tsuki-backup" || parsed?.version !== 1 || !parsed?.data || typeof parsed.data !== "object" || Array.isArray(parsed.data)) {
      Alert.alert("Unsupported backup", "This file is not a supported TSUKI backup."); return;
    }
    const entries = Object.entries(parsed.data).filter(([key, value]) => isBackupKey(key) && typeof value === "string") as [string, string][];
    if (!entries.length) { Alert.alert("Nothing to restore", "No compatible TSUKI settings or library data were found."); return; }
    Alert.alert("Restore TSUKI backup?", `This will replace ${entries.length} saved settings and library records on this device. Account tokens are never restored.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Restore", style: "destructive", onPress: () => {
        setBusy(true);
        AsyncStorage.getAllKeys().then((keys) => AsyncStorage.multiRemove(keys.filter(isBackupKey))).then(() => AsyncStorage.multiSet(entries)).then(() => { Alert.alert("Restore complete", "Your TSUKI settings and library data have been restored."); }).catch(() => Alert.alert("Restore failed", "Some data could not be restored.")).finally(() => setBusy(false));
      } },
    ]);
  };

  return <View style={[s.root, { backgroundColor: theme.background }]}><ScrollView contentContainerStyle={s.content}>
    <Pressable onPress={() => router.back()} style={s.back}><Ionicons name="chevron-back" size={21} color={theme.accent}/><Text style={[s.backText, { color: theme.accent }]}>Profile</Text></Pressable>
    <Text style={[s.eyebrow, { color: theme.accent }]}>YOUR DATA</Text><Text style={s.title}>Backup & restore</Text>
    <Text style={s.description}>Export your watchlist, watch progress and app customization, then restore them on another device. OAuth tokens and secrets are excluded.</Text>
    <Pressable disabled={busy} onPress={exportBackup} style={[s.action, { backgroundColor: theme.accent }]}><Ionicons name="cloud-upload-outline" size={18} color="#171322"/><Text style={s.actionText}>{busy ? "Working…" : "Create backup"}</Text></Pressable>
    <Text style={s.label}>RESTORE FROM BACKUP</Text>
    <TextInput value={backupText} onChangeText={setBackupText} multiline textAlignVertical="top" placeholder="Paste your TSUKI backup JSON here…" placeholderTextColor="#777187" style={s.input}/>
    <Pressable disabled={busy || !backupText.trim()} onPress={restoreBackup} style={[s.restore, { borderColor: theme.accent, opacity: busy || !backupText.trim() ? 0.45 : 1 }]}><Ionicons name="cloud-download-outline" size={17} color={theme.accent}/><Text style={[s.restoreText, { color: theme.accent }]}>Restore backup</Text></Pressable>
    <Text style={s.foot}>Backups stay under your control. Keep the exported JSON somewhere private.</Text>
  </ScrollView></View>;
}

const s = StyleSheet.create({
  root: { flex: 1 }, content: { padding: 23, paddingTop: 60, paddingBottom: 80 },
  back: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 28 }, backText: { fontSize: 12 },
  eyebrow: { fontSize: 9, letterSpacing: 2, fontWeight: "800" }, title: { color: "#F7F3FF", fontSize: 32, fontWeight: "800", marginTop: 8 },
  description: { color: "#A09AAC", fontSize: 12, lineHeight: 19, marginTop: 10, marginBottom: 24 },
  action: { height: 48, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 }, actionText: { color: "#171322", fontSize: 11, fontWeight: "800" },
  label: { color: "#BDA9DE", fontSize: 9, letterSpacing: 1.5, fontWeight: "800", marginTop: 30, marginBottom: 10 },
  input: { minHeight: 180, borderRadius: 15, borderWidth: 1, borderColor: "rgba(255,255,255,.14)", backgroundColor: "rgba(255,255,255,.045)", color: "#F4EFFB", padding: 13, fontSize: 10 },
  restore: { height: 46, borderRadius: 14, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 12 }, restoreText: { fontSize: 11, fontWeight: "800" },
  foot: { color: "#777187", fontSize: 9, lineHeight: 15, textAlign: "center", marginTop: 22 },
});