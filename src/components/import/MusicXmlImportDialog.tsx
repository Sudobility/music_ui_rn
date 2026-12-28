import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { FormModal, Text } from '@sudobility/components-rn';
import { allNotes } from '@sudobility/music_types';
import type { Score } from '@sudobility/music_types';

export type MusicXmlImportDialogProps = {
  open: boolean;
  score: Score;
  warnings: readonly string[];
  fileName?: string;
  importing: boolean;
  onClose: () => void;
  onImport: () => void;
};

export function MusicXmlImportDialog({
  open,
  score,
  warnings,
  fileName,
  importing,
  onClose,
  onImport,
}: MusicXmlImportDialogProps) {
  const { t } = useTranslation();
  return (
    <FormModal
      visible={open}
      title={t('dashboard.importMusicXml')}
      onClose={() => {
        if (!importing) onClose();
      }}
      closeAriaLabel={t('common.closeDialog')}
      actions={[
        {
          label: t('common.cancel'),
          onPress: onClose,
          variant: 'ghost',
          disabled: importing,
        },
        {
          label: t('dashboard.importMusicXml'),
          onPress: onImport,
          variant: 'primary',
          loading: importing,
        },
      ]}
    >
      <View className='gap-2'>
        {fileName && <Text>{fileName}</Text>}
        <Text>
          {t('importXml.summary', {
            tracks: score.tracks.length,
            notes: allNotes(score).length,
          })}
        </Text>
        {warnings.length ? (
          <View accessibilityLabel={t('importXml.warnings')} className='gap-1'>
            <Text>{t('importXml.skipped')}</Text>
            {warnings.map((warning, index) => (
              <Text key={index}>{warning}</Text>
            ))}
          </View>
        ) : (
          <Text>{t('importXml.allSupported')}</Text>
        )}
      </View>
    </FormModal>
  );
}
