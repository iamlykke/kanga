import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export interface TabConfig {
  label: string;
  icon: IconName;
  activeIcon: IconName;
  /** The round button next to the bar while this tab is open, e.g. «+» on Траты. */
  action?: { icon: IconName; label: string; onPress: () => void };
}

interface TabBarProps extends BottomTabBarProps {
  tabs: Readonly<Record<string, TabConfig>>;
}

const BAR_HEIGHT = 60;

/**
 * The v2 bottom bar: a white capsule with the tabs, the active one on a tinted pill, and the
 * open tab's main action as a round accent button beside it, in the same row, so it never
 * covers the list above.
 */
export function TabBar({ state, descriptors, emitter, navigateToTab, tabs }: TabBarProps) {
  const theme = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const activeRoute = state.routes[state.index];
  const action = activeRoute ? tabs[activeRoute.name]?.action : undefined;

  // 20 under the bar as in the mockup. The iOS home indicator area counts as part of it; Android's
  // inset doesn't: with three-button navigation the system draws over everything inside it.
  const belowBar = Platform.OS === 'android' ? insets.bottom + 8 : insets.bottom - 14;

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(belowBar, 20) }]}>
      <View style={styles.bar} role="tablist">
        {state.routes.map((route, index) => {
          const tab = tabs[route.name];
          if (!tab || !descriptors[route.key]) return null;
          const focused = index === state.index;
          const color = focused ? theme.colors.accent : theme.colors.textMuted;
          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.label}
              style={({ pressed }) => [
                styles.tab,
                focused && styles.tabActive,
                pressed && !focused && styles.tabPressed,
              ]}
            >
              <Icon name={focused ? tab.activeIcon : tab.icon} size={20} color={color} />
              <AppText
                variant="caption"
                weight={focused ? 'semibold' : 'medium'}
                numberOfLines={1}
                style={[styles.label, { color }]}
              >
                {tab.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {action && (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
        >
          <Icon name={action.icon} size={26} color={theme.colors.onAccent} />
        </Pressable>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.sm + 2,
    paddingTop: t.spacing.sm,
    paddingHorizontal: t.spacing.lg,
    backgroundColor: t.colors.background,
  },
  bar: {
    flex: 1,
    flexDirection: 'row',
    height: BAR_HEIGHT,
    padding: 6,
    borderRadius: BAR_HEIGHT / 2,
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.colors.border,
    shadowColor: t.colors.ink,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: 24,
  },
  tabActive: { backgroundColor: t.colors.accentTint },
  tabPressed: { backgroundColor: t.colors.surfaceMuted },
  label: { fontSize: 10, lineHeight: 13 },
  action: {
    width: BAR_HEIGHT,
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    backgroundColor: t.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: t.colors.accent,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  actionPressed: { backgroundColor: t.colors.accentPressed },
}));
