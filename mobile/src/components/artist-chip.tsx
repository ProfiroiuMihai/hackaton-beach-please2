import { Image } from "expo-image";
import { StyleSheet } from "react-native";
import { media } from "@/lib/api";
import { artistOf } from "@/lib/festival";
import { C } from "@/theme";
import { T, Tap } from "./ui";

// A concert someone saw: the artist's face and name, opening the artist in the line-up.
export function ArtistChip({ artist, note, small }: { artist: string; note?: string; small?: boolean }) {
  const photo = artistOf(artist)?.photo;
  const size = small ? 18 : 22;
  return (
    <Tap href={{ pathname: "/lineup", params: { artist } }} style={[s.chip, small && s.small]}>
      {photo ? <Image source={{ uri: media(photo) }} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" /> : null}
      <T v="bold" size={small ? 11 : 12} color={C.brand2}>
        {artist}
        {note ? ` · ${note}` : ""}
      </T>
    </Tap>
  );
}

const s = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    backgroundColor: "rgba(226,76,248,0.2)",
    paddingLeft: 3,
    paddingRight: 12,
    paddingVertical: 3,
  },
  small: { paddingRight: 8, paddingVertical: 2, gap: 4 },
});
