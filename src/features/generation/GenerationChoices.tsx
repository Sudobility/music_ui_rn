/**
 * Generate Again: the choices the last generation was built from, a lock beside
 * each, and a button that rolls the rest.
 *
 * The web app's panel, and it replaces this app's in-editor Generate Score
 * sheet. That sheet asked for a whole new score from inside the project already
 * open, which the web had stopped offering — whole-score generation is where a
 * project starts (New Project), and what an open project offers is *another
 * take on the same request*. Two generations of one request are two pieces,
 * because the server rolls a groove, a chord cycle, a hook and the rest afresh
 * each time; locking one keeps it and re-rolls the others.
 *
 * Which choices are lockable, their order, how the melody carrier is shown and
 * what a lock actually sends are music_lib's (`lockableChoiceRows`,
 * `lockableChoiceValue`, `regenerateWithLocks`), so this panel cannot lock
 * something the web's does not. The request itself is built by the caller,
 * which owns the generation runner.
 *
 * Generating again replaces the whole score, so it asks first.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Select, Switch, Text } from '@sudobility/components-rn';
import { getMusicPlayerIfInitialized } from '@sudobility/music_player/core';
import {
  generationChoiceLabelKey,
  lockableChoiceRows,
  lockableChoiceValue,
  regenerateCreditEstimate,
} from '@sudobility/music_lib';
import type { LockableChoice } from '@sudobility/music_lib';
import type { GenerationRecord } from '@sudobility/music_types';
import { ConfirmSheet } from '../../components/controls';
import { usePendingAction } from '../../components/controls';
import { groovePreviews } from '@sudobility/music_lib';
import { playGroovePreview } from './groove-preview';

export type GenerationChoicesProps = {
  record: GenerationRecord;
  /** True while a job owns the project: nothing can be started then. */
  generating: boolean;
  /**
   * The locked choices, in the order they are shown. Answers once the job has
   * been accepted (or refused): until then the confirm spins and stays up.
   */
  onGenerateAgain: (
    lockedKeys: LockableChoice[],
    groove?: string
  ) => void | Promise<unknown>;
  onVaryGroove?: () => void | Promise<unknown>;
};

export function GenerationChoices({
  record,
  generating,
  onGenerateAgain,
  onVaryGroove,
}: GenerationChoicesProps) {
  const { t } = useTranslation();
  const [locked, setLocked] = useState<ReadonlySet<LockableChoice>>(new Set());
  const [confirming, setConfirming] = useState<'score' | 'kit' | null>(null);
  const [picked, setPicked] = useState<{
    record: GenerationRecord;
    name: string;
  } | null>(null);
  const [playingRecord, setPlayingRecord] = useState<GenerationRecord | null>(
    null
  );
  const playing = playingRecord === record;
  const [previewError, setPreviewError] = useState(false);
  const cancelPreview = useRef<(() => void) | null>(null);
  const previewRun = useRef(0);
  const stopPreview = useCallback(() => {
    previewRun.current++;
    cancelPreview.current?.();
    cancelPreview.current = null;
  }, []);
  useEffect(() => stopPreview, [record, stopPreview]);

  const { request, choices } = record;
  const kit = request.tracks.find(track => track.clef === 'percussion');
  const meter = `${request.timeSignature?.numerator ?? 4}/${request.timeSignature?.denominator ?? 4}`;
  const previews = kit
    ? groovePreviews(request.style, choices.groove, meter)
    : [];
  const selectedName = picked?.record === record ? picked.name : choices.groove;
  const selected = previews.find(groove => groove.name === selectedName);
  const canVary =
    onVaryGroove && previews.some(groove => groove.name === choices.groove);

  async function audition() {
    if (playing) {
      stopPreview();
      setPlayingRecord(null);
      return;
    }
    if (!selected || !kit) return;
    const player = getMusicPlayerIfInitialized();
    setPreviewError(!player);
    if (!player) return;
    const run = ++previewRun.current;
    setPlayingRecord(record);
    try {
      // The native backend may still be loading its soundfont on the first
      // tap. Start the two-bar clock after it has prepared.
      await player.prepare();
      if (previewRun.current !== run) return;
      cancelPreview.current = playGroovePreview(
        player,
        selected,
        kit.midiProgram,
        request.tempo ?? 110,
        () => {
          cancelPreview.current = null;
          setPlayingRecord(null);
        }
      );
    } catch {
      if (previewRun.current !== run) return;
      setPlayingRecord(null);
      setPreviewError(true);
    }
  }

  const starting = usePendingAction();
  const rows = lockableChoiceRows(record);
  // The same request again, so the same bill: its bars times its tracks.
  const estimatedCredits = regenerateCreditEstimate(record);

  const toggle = (key: LockableChoice): void =>
    setLocked(current => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <View className='gap-2'>
      <Text className='text-foreground text-sm font-semibold'>
        {t('generationChoices.heading')}
      </Text>
      <Text className='text-muted-foreground text-sm'>
        {t('generationChoices.hint')}
      </Text>
      {rows.map(key => {
        const name = t(generationChoiceLabelKey(key));
        return (
          <View key={key} className='flex-row items-center gap-2'>
            <Switch
              checked={locked.has(key)}
              disabled={generating}
              onCheckedChange={() => toggle(key)}
              accessibilityLabel={t('generationChoices.lock', { name })}
            />
            <Text className='text-muted-foreground text-sm'>{`${name}:`}</Text>
            <Text className='text-foreground flex-1 text-sm' numberOfLines={2}>
              {key === 'groove' && selected
                ? selected.name
                : lockableChoiceValue(choices, key)}
            </Text>
          </View>
        );
      })}
      {previews.length > 0 && (
        <View className='gap-2'>
          <Text className='text-foreground text-sm'>
            {t('generationChoices.grooveFamily')}
          </Text>
          <Select
            value={selected?.name ?? ''}
            placeholder={t('generationChoices.selectGroove')}
            accessibilityLabel={t('generationChoices.grooveFamily')}
            disabled={generating || playing}
            options={previews.map(({ name }) => ({ value: name, label: name }))}
            onValueChange={name => {
              setPicked({ record, name });
              setLocked(current => new Set([...current, 'groove']));
            }}
          />
          <View className='flex-row flex-wrap gap-2'>
            <Button
              variant='secondary'
              size='sm'
              disabled={!selected || generating}
              onPress={() => void audition()}
            >
              {t(
                playing
                  ? 'generationChoices.stopPreview'
                  : 'generationChoices.preview'
              )}
            </Button>
            {canVary && (
              <Button
                variant='secondary'
                size='sm'
                disabled={generating}
                onPress={() => setConfirming('kit')}
              >
                {t('generationChoices.varyDrums')}
              </Button>
            )}
          </View>
          {previewError && (
            <View accessibilityLiveRegion='polite'>
              <Text className='text-muted-foreground text-sm'>
                {t('generationChoices.previewUnavailable')}
              </Text>
            </View>
          )}
        </View>
      )}
      <View className='flex-row'>
        <Button
          variant='secondary'
          size='sm'
          disabled={generating}
          loading={starting.pending}
          onPress={() => setConfirming('score')}
        >
          {locked.size > 0
            ? t('generationChoices.againKeeping', { count: locked.size })
            : t('generationChoices.again')}
        </Button>
      </View>
      {estimatedCredits > 0 ? (
        <Text className='text-muted-foreground text-sm'>
          {t('generate.estimate', { count: estimatedCredits })}
        </Text>
      ) : null}
      <ConfirmSheet
        open={confirming !== null}
        title={t(
          confirming === 'kit'
            ? 'generationChoices.varyTitle'
            : 'generationChoices.confirmTitle'
        )}
        message={t(
          confirming === 'kit'
            ? 'generationChoices.varyMessage'
            : 'generationChoices.confirmMessage'
        )}
        confirmLabel={t(
          confirming === 'kit'
            ? 'generationChoices.varyDrums'
            : 'generationChoices.confirm'
        )}
        destructive
        busy={starting.pending}
        onCancel={() => setConfirming(null)}
        onConfirm={() =>
          void starting.run(async () => {
            try {
              stopPreview();
              setPlayingRecord(null);
              if (confirming === 'kit') {
                await onVaryGroove?.();
              } else {
                const kept = rows.filter(key => locked.has(key));
                if (
                  locked.has('groove') &&
                  selected &&
                  selected.name !== choices.groove
                ) {
                  await onGenerateAgain(kept, selected.name);
                } else {
                  await onGenerateAgain(kept);
                }
              }
            } finally {
              setConfirming(null);
            }
          })
        }
      />
    </View>
  );
}
