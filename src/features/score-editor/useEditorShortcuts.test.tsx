import { jest } from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import { TextInput } from 'react-native';
import type { EditorKeyChord } from '@sudobility/music_types';
import { testDocument } from '../../test/render';
import { useEditorShortcuts } from './useEditorShortcuts';

it('delegates desktop keys to the shared score editor and ignores text input', () => {
  const document = testDocument();
  const togglePlay = jest.fn();
  const detach = jest.fn();
  let emit!: (chord: EditorKeyChord) => void;
  const subscribe = (handler: (chord: EditorKeyChord) => void) => {
    emit = handler;
    return detach;
  };

  function Probe() {
    useEditorShortcuts(
      document.store,
      { togglePlay },
      undefined,
      true,
      subscribe
    );
    return null;
  }

  const view = render(<Probe />);
  const chord = { key: 'n', shift: false, mod: false, alt: false };
  act(() => emit(chord));
  expect(document.store.getState().noteInput).toBe(true);
  act(() => emit({ ...chord, key: ' ' }));
  expect(togglePlay).toHaveBeenCalledTimes(1);

  const focus = jest
    .spyOn(TextInput.State, 'currentlyFocusedInput')
    .mockReturnValue(
      {} as ReturnType<typeof TextInput.State.currentlyFocusedInput>
    );
  try {
    act(() => emit({ ...chord, key: ' ' }));
    expect(togglePlay).toHaveBeenCalledTimes(1);
  } finally {
    focus.mockRestore();
  }

  view.unmount();
  expect(detach).toHaveBeenCalledTimes(1);
});
