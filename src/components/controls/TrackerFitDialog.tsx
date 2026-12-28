import { View } from 'react-native';
import { FormModal, Text } from '@sudobility/components-rn';
import type { TrackerFitLoss } from '@sudobility/music_types';
import { useTranslation } from 'react-i18next';

export type TrackerFitDialogProps = {
  open: boolean;
  format: string;
  losses: ReadonlyArray<{ kind: TrackerFitLoss; count: number }>;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
};

export function TrackerFitDialog({
  open,
  format,
  losses,
  onConfirm,
  onCancel,
  busy = false,
}: TrackerFitDialogProps) {
  const { t } = useTranslation();
  return (
    <FormModal
      visible={open}
      title={t('trackerFit.title', { format })}
      onClose={() => {
        if (!busy) onCancel();
      }}
      closeAriaLabel={t('common.closeDialog')}
      saving={busy}
      actions={[
        {
          label: t('common.cancel'),
          onPress: onCancel,
          variant: 'ghost',
          disabled: busy,
        },
        {
          label: t('trackerFit.exportAnyway'),
          onPress: onConfirm,
          loading: busy,
        },
      ]}
    >
      <View className='gap-2'>
        {losses.map(({ kind, count }) => (
          <Text key={kind} className='text-foreground text-base'>
            {t(`trackerFit.${kind}`, { count, format })}
          </Text>
        ))}
      </View>
    </FormModal>
  );
}
