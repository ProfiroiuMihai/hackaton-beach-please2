import * as Clipboard from "expo-clipboard";
import { Pencil, Share2 } from "lucide-react-native";
import { useState } from "react";
import { Platform, Pressable, Share, TextInput, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { act, API_URL } from "@/lib/api";
import { useSession } from "@/lib/session";
import { C, F } from "@/theme";
import { buzz } from "./burst";
import { Btn, Card, T } from "./ui";

export const MONO = Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" });

// Share a link with the phone's share sheet; copy it where there is none.
export async function shareLink(url: string, title: string, text?: string) {
  try {
    await Share.share(Platform.OS === "ios" ? { url, message: text ?? title, title } : { message: text ? `${text} ${url}` : url, title });
  } catch {
    try {
      await Clipboard.setStringAsync(url);
    } catch {}
  }
}

// Text field in the app's look: dark, rounded, green ring while focused.
export function Field({
  value,
  onChangeText,
  placeholder,
  maxLength,
  mono,
  upper,
  onSubmit,
  autoFocus,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  maxLength?: number;
  mono?: boolean;
  upper?: boolean;
  onSubmit?: () => void;
  autoFocus?: boolean;
}) {
  const [focus, setFocus] = useState(false);
  return (
    <TextInput
      value={value}
      autoFocus={autoFocus}
      onChangeText={(v) => onChangeText(upper ? v.toUpperCase() : v)}
      placeholder={placeholder}
      placeholderTextColor="rgba(255,255,255,0.35)"
      maxLength={maxLength}
      autoCapitalize={upper ? "characters" : "sentences"}
      autoCorrect={false}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      onSubmitEditing={onSubmit}
      returnKeyType={onSubmit ? "go" : "done"}
      style={{
        flex: 1,
        minWidth: 0,
        borderRadius: 16,
        backgroundColor: "rgba(255,255,255,0.05)",
        paddingHorizontal: 16,
        paddingVertical: 13,
        color: C.text,
        fontSize: mono ? 15 : 16,
        fontFamily: mono ? MONO : F.semibold,
        letterSpacing: mono ? 3 : 0,
        borderWidth: 2,
        borderColor: focus ? "rgba(0,255,0,0.6)" : "transparent",
      }}
    />
  );
}

// Joining with a code someone sent: kept small, under "bring the phones together".
export function JoinByCode({ onChange }: { onChange: () => void }) {
  const { refresh } = useSession();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const join = async () => {
    setPending(true);
    setError("");
    try {
      await act("joinCrew", { code });
      buzz("success");
      await refresh();
      onChange();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  };

  if (!open)
    return (
      <Pressable onPress={() => setOpen(true)} style={{ paddingVertical: 10, alignItems: "center" }}>
        <T v="semibold" size={13} color={C.muted}>
          Ai primit un cod de gașcă? <T v="bold" size={13} color={C.brand}>Scrie-l aici</T>
        </T>
      </Pressable>
    );
  return (
    <Card style={{ padding: 16 }}>
      <T v="caps" size={10} color={C.muted}>
        Codul gaștii
      </T>
      <View style={{ marginTop: 8, flexDirection: "row", gap: 8 }}>
        <Field value={code} onChangeText={setCode} maxLength={6} placeholder="ABC123" mono upper onSubmit={code.length >= 4 ? join : undefined} />
        <Btn kind="quiet" textColor={C.text} title={pending ? "…" : "Intru"} onPress={join} disabled={pending || code.length < 4} style={{ paddingVertical: 12 }} />
      </View>
      {error ? (
        <T size={13} color={C.bad} style={{ marginTop: 8 }}>
          {error}
        </T>
      ) : null}
    </Card>
  );
}

// The crew's name, editable in place by anyone in it. A new crew is "Gașca lui …" until renamed.
export function CrewName({ name, size = 36, onChange }: { name: string; size?: number; onChange: () => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const [pending, setPending] = useState(false);
  const save = async () => {
    if (!value.trim() || value.trim() === name) return setEditing(false);
    setPending(true);
    try {
      await act("renameCrew", { name: value });
      buzz("success");
      onChange();
      setEditing(false);
    } catch {
    } finally {
      setPending(false);
    }
  };
  if (editing)
    return (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Field value={value} onChangeText={setValue} maxLength={28} placeholder="Numele gaștii" onSubmit={save} autoFocus />
        <Btn title={pending ? "…" : "Gata"} onPress={save} disabled={pending} style={{ paddingVertical: 12, paddingHorizontal: 16 }} />
      </View>
    );
  return (
    <Pressable
      onPress={() => {
        setValue(name.startsWith("Gașca lui ") ? "" : name);
        setEditing(true);
      }}
      style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
      accessibilityLabel="Schimbă numele gaștii"
    >
      <T v="display" size={size} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.6} style={{ flexShrink: 1 }}>
        {name}
      </T>
      <Pencil size={16} color="rgba(255,255,255,0.6)" />
    </Pressable>
  );
}

// The crew's code and QR. The QR holds the web link, so people without the app can open it too.
export function CrewInvite({ code, name }: { code: string; name: string }) {
  const url = `${API_URL}/app/quests/crew/join/${code}`;
  return (
    <Card style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 16 }}>
      <View style={{ borderRadius: 16, backgroundColor: "#fff", padding: 8 }}>
        <QRCode value={url} size={84} ecl="M" />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T v="caps" size={10} color={C.muted}>
          Cod de gașcă
        </T>
        <T v="display" size={30} style={{ letterSpacing: 4.5 }}>
          {code}
        </T>
        <Pressable
          onPress={() => shareLink(url, `Intră în ${name}`, `Hai în gașca ${name} pe Beach, Please! Quests`)}
          style={{ marginTop: 8, flexDirection: "row", alignItems: "center", gap: 6 }}
        >
          <Share2 size={14} color={C.brand} />
          <T v="bold" size={13} color={C.brand}>
            Trimite invitația
          </T>
        </Pressable>
      </View>
    </Card>
  );
}

export function LeaveCrew({ onChange }: { onChange: () => void }) {
  const { refresh } = useSession();
  const [pending, setPending] = useState(false);
  const [sure, setSure] = useState(false);
  return (
    <Pressable
      disabled={pending}
      onPress={async () => {
        if (!sure) return setSure(true);
        setPending(true);
        try {
          await act("leaveCrew");
          await refresh();
          onChange();
        } finally {
          setPending(false);
          setSure(false);
        }
      }}
      style={{ width: "100%", paddingVertical: 12, alignItems: "center" }}
    >
      <T v="semibold" size={12} color={C.muted}>
        {sure ? "Sigur? Apasă încă o dată ca să ieși din gașcă" : "Ieși din gașcă"}
      </T>
    </Pressable>
  );
}

export function AddToCrew({ friendId, onChange }: { friendId: string; onChange: () => void }) {
  const [pending, setPending] = useState(false);
  return (
    <Pressable
      disabled={pending}
      onPress={async () => {
        setPending(true);
        try {
          await act("mergeCrew", { friendId });
          onChange();
        } finally {
          setPending(false);
        }
      }}
      style={{ borderRadius: 999, backgroundColor: C.brand, paddingHorizontal: 12, paddingVertical: 6, opacity: pending ? 0.5 : 1 }}
    >
      <T v="extrabold" size={11} color="#000">
        {pending ? "…" : "În gașcă"}
      </T>
    </Pressable>
  );
}
