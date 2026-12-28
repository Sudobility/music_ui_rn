import { useEffect, useRef } from 'react';
import { TextInput } from 'react-native';
import { runEditorShortcut } from '@sudobility/music_editing';
import type {
  ClipboardPrompts,
  EditingState,
  EditingStoreApi,
} from '@sudobility/music_editing';
import type { EditorKeyChord } from '@sudobility/music_types';

export type PlaybackToggle = { togglePlay: () => void | Promise<void> };
export type SubscribeEditorKeys = (
  handle: (chord: EditorKeyChord) => void
) => () => void;

/** The host supplies its desktop key source. The editing commands are the same as web. */
export function useEditorShortcuts<T extends EditingState>(
  store: EditingStoreApi<T>,
  controller: PlaybackToggle,
  clipboard?: ClipboardPrompts,
  enabled = true,
  subscribe?: SubscribeEditorKeys
): void {
  const latest = useRef({ controller, clipboard });
  latest.current = { controller, clipboard };
  useEffect(() => {
    if (!enabled || !subscribe) return;
    return subscribe(chord => {
      const { controller, clipboard } = latest.current;
      if (
        TextInput.State.currentlyFocusedInput() ||
        clipboard?.pendingCut ||
        clipboard?.pendingPaste
      )
        return;
      runEditorShortcut(store, chord, {
        togglePlay: () => {
          void controller.togglePlay();
        },
        requestCut: clipboard?.requestCut,
        requestPaste: clipboard?.requestPaste,
      });
    });
  }, [store, enabled, subscribe]);
}
