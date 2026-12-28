import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, FormModal, Text } from '@sudobility/components-rn';
import { SHORTCUTS, shortcutGroupLabelKey } from '@sudobility/music_editing';
import { SHORTCUT_GROUPS } from '@sudobility/music_types';

/**
 * The shortcuts under their groups, in the declared order, with a group that
 * has no rows left out rather than printed as an empty heading.
 */
export function shortcutSections() {
  return SHORTCUT_GROUPS.map(group => ({
    group,
    /*
      `shortcutGroupLabelKey`, never a template here: this built
      `shortcuts.<group>`, which neither locale has, and so printed the key as
      every heading. The web docs page reads the same function.
    */
    titleKey: shortcutGroupLabelKey(group),
    rows: SHORTCUTS.filter(row => row.group === group),
  })).filter(section => section.rows.length > 0);
}

export interface ShortcutHelpDialogProps {
  open: boolean;
  onClose: () => void;
  onOpenDocs?: () => void;
}

export function ShortcutHelpDialog({
  open,
  onClose,
  onOpenDocs,
}: ShortcutHelpDialogProps) {
  const { t } = useTranslation();
  return (
    <FormModal
      visible={open}
      title={t('editor.keyboardShortcuts')}
      onClose={onClose}
      closeAriaLabel={t('common.closeDialog')}
      // No bottom bar: there is nothing to confirm, and a Close would
      // duplicate the × the shell carries.
      actions={[]}
    >
      <View className='gap-2 p-1'>
        {shortcutSections().map(section => (
          <View key={section.group}>
            <Text className='text-muted-foreground pt-3 pb-1 text-sm font-semibold uppercase'>
              {t(section.titleKey)}
            </Text>
            {section.rows.map((row, index) => (
              <View
                key={`${row.actionKey}-${index}`}
                className='border-border/50 flex-row items-center justify-between gap-3 border-b py-2'
              >
                <Text className='text-foreground flex-1 text-base'>
                  {t(row.actionKey)}
                </Text>
                <Text className='text-muted-foreground text-base'>
                  {/* Either literal keys, or a translated description of a
                      gesture that is not a chord — a drag, say. */}
                  {row.keys ?? (row.keysKey ? t(row.keysKey) : '')}
                </Text>
              </View>
            ))}
          </View>
        ))}
        {onOpenDocs ? (
          <Button variant='outline' onPress={onOpenDocs}>
            {t('editor.shortcutsInDocs', 'Keyboard shortcuts in the docs')}
          </Button>
        ) : null}
      </View>
    </FormModal>
  );
}
