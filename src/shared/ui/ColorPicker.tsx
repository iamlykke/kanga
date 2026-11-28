import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { makeStyles, useTheme, USER_COLORS, type UserColor } from '@/shared/theme';

interface ColorPickerProps {
  value: UserColor;
  onChange: (color: UserColor) => void;
}

/** Eight color swatches; each has a 44 pt hit area around a 32 pt circle. */
export function ColorPicker({ value, onChange }: ColorPickerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {USER_COLORS.map((color) => {
        const selected = color === value;
        return (
          <Pressable
            key={color}
            onPress={() => onChange(color)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={t(`colors.${color}`)}
            style={styles.hit}
          >
            <View style={[styles.ring, selected && styles.ringSelected]}>
              <View style={[styles.swatch, { backgroundColor: theme.colors.user[color].solid }]} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  hit: {
    width: t.hitTarget,
    height: t.hitTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  ringSelected: { borderColor: t.colors.textPrimary },
  swatch: { width: 30, height: 30, borderRadius: 15 },
}));
