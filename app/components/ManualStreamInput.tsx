import { useState } from "react";
import { Pressable, Text, TextInput, View, StyleSheet } from "react-native";
import type { StreamFormat } from "../streaming/types";

type Props = {
  accent: string;
  onPlay: (url: string, format: StreamFormat) => void;
};

/**
 * Plays a direct HTTPS media URL supplied by the user from a source they are
 * authorised to access. TSUKI does not scrape sites or bypass player controls.
 */
export function ManualStreamInput({ accent, onPlay }: Props) {
  const [url, setUrl] = useState("");
  const [format, setFormat] = useState<"hls" | "mp4">("hls");
  const [error, setError] = useState("");

  const submit = () => {
    const value = url.trim();
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password) {
        throw new Error("Use a valid HTTPS media URL.");
      }
      if (parsed.hostname === "localhost" || parsed.hostname.endsWith(".local") ||
          /^127\\./.test(parsed.hostname) || /^10\\./.test(parsed.hostname) ||
          /^192\\.168\\./.test(parsed.hostname) || /^172\\.(1[6-9]|2[0-9]|3[01])\\./.test(parsed.hostname)) {
        throw new Error("Local network URLs are not supported.");
      }
      setError("");
      onPlay(value, format === "hls" ? "application/vnd.apple.mpegurl" : "video/mp4");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Enter a valid HTTPS media URL.");
    }
  };

  return (
    <View style={s.panel}>
      <Text style={s.heading}>PLAY YOUR OWN AUTHORISED SOURCE</Text>
      <Text style={s.help}>Paste a direct HLS (.m3u8) or MP4 link from a service you can access.</Text>
      <TextInput
        value={url}
        onChangeText={setUrl}
        placeholder="https://…"
        placeholderTextColor="#81798F"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        style={s.input}
      />
      <View style={s.row}>
        <Pressable onPress={() => setFormat("hls")} style={[s.option, format === "hls" && { borderColor: accent }]}>
          <Text style={[s.optionText, format === "hls" && { color: accent }]}>HLS</Text>
        </Pressable>
        <Pressable onPress={() => setFormat("mp4")} style={[s.option, format === "mp4" && { borderColor: accent }]}>
          <Text style={[s.optionText, format === "mp4" && { color: accent }]}>MP4</Text>
        </Pressable>
        <Pressable onPress={submit} style={[s.play, { backgroundColor: accent }]}>
          <Text style={s.playText}>Play source</Text>
        </Pressable>
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  panel: { marginTop: 18, padding: 14, borderRadius: 15, backgroundColor: "rgba(255,255,255,.045)", borderWidth: 1, borderColor: "rgba(255,255,255,.1)" },
  heading: { color: "#D8C5FF", fontSize: 9, fontWeight: "900", letterSpacing: 1.1 },
  help: { color: "#928B9F", fontSize: 10, lineHeight: 15, marginTop: 6 },
  input: { marginTop: 11, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 10, color: "#F7F3FF", backgroundColor: "rgba(0,0,0,.25)", borderWidth: 1, borderColor: "rgba(255,255,255,.13)", fontSize: 11 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  option: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 9, borderWidth: 1, borderColor: "rgba(255,255,255,.15)" },
  optionText: { color: "#CFC4E3", fontSize: 9, fontWeight: "800" },
  play: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 9 },
  playText: { color: "#191326", fontSize: 10, fontWeight: "900" },
  error: { color: "#E99AA9", fontSize: 10, marginTop: 8 },
});
