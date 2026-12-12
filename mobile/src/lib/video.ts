import type { VideoPlayer } from "expo-video";

// expo-video players are controlled by assigning their properties. Doing it in one helper keeps
// React Compiler from reading those assignments as a component mutating a hook's result.
export function setPlayer(p: VideoPlayer, props: { muted?: boolean; loop?: boolean; currentTime?: number }) {
  if (props.muted !== undefined) p.muted = props.muted;
  if (props.loop !== undefined) p.loop = props.loop;
  if (props.currentTime !== undefined) p.currentTime = props.currentTime;
}
