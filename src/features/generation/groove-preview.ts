import { groovePreviewSchedule } from '@sudobility/music_lib';
import type { GroovePreview } from '@sudobility/music_lib';

type AuditionPlayer = {
  noteOn(midi: number, program: number, isPercussion: boolean): void;
  noteOff(midi: number): void;
};
export function playGroovePreview(
  player: AuditionPlayer,
  groove: GroovePreview,
  program: number,
  bpm: number,
  onFinish: () => void
): () => void {
  const { hits, durationMs, noteLengthMs } = groovePreviewSchedule(groove, bpm);
  const timers: Array<ReturnType<typeof setTimeout>> = [];
  const sounding = new Set<number>();
  for (const { midi, atMs } of hits) {
    timers.push(
      setTimeout(() => {
        sounding.add(midi);
        player.noteOn(midi, program, true);
        timers.push(
          setTimeout(() => {
            player.noteOff(midi);
            sounding.delete(midi);
          }, noteLengthMs)
        );
      }, atMs)
    );
  }
  timers.push(setTimeout(onFinish, durationMs + 80));

  return () => {
    for (const timer of timers) clearTimeout(timer);
    for (const midi of sounding) player.noteOff(midi);
    sounding.clear();
  };
}
