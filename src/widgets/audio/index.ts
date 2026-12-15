// @chris/ui/audio: players and seek controls for sound. No dependencies beyond the library: playback is a plain
// <audio> element, real waveforms are decoded with the Web Audio API.
//
//   one sound inline .......... <AudioPlayer src variant="line" | "bars" | "waveform" />
//   an app-wide playlist ...... <AudioProvider tracks> + <NowPlayingBar /> + <TrackList /> (+ useAudioPlayback, useTrack)
//   just the seek control ..... <AudioScrubber variant time duration onSeek />
export { AudioScrubber, type AudioScrubberProps, type ScrubberVariant } from "./scrubber";
export { PlayButton, TransportControls, TimeLabel, type PlayButtonProps, type TransportControlsProps } from "./controls";
export { AudioPlayer, type AudioPlayerProps } from "./player";
export { AudioProvider, useAudioPlayback, useAudioProgress, useTrack, type AudioTrack, type AudioPlayback, type AudioProgress } from "./queue";
export { NowPlayingBar, TrackCover, type NowPlayingBarProps } from "./now-playing";
export { TrackList, TrackRow, type TrackListProps, type TrackRowProps } from "./track-list";
export { formatTime, loadPeaks, seededPeaks, resample, type Peaks, type PeaksStatus } from "./engine";
export { useAudioElement, useAudioPeaks, type AudioElementState, type AudioElementControls } from "./hooks";
