/**
 * Shown when the KYC status read fails and the app genuinely does not know
 * whether this partner is approved.
 *
 * Both of the obvious fallbacks are wrong. Falling through to the tabs puts
 * an unapproved partner on a Home tab where every request 403s; falling
 * through to the KYC checklist tells an approved partner to upload documents
 * they have already had approved, with no way back. So the app says it does
 * not know, and offers the only two actions that help: try again, or log out.
 */

import React from 'react';
import {View, Pressable, StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Text} from '../../atoms/Text';
import {Icon} from '../../atoms/Icon';
import {useTheme} from '../../../hooks/useTheme';
import {radii} from '../../../theme/tokens';
import {confirmLogout} from '../../../utils/logout.utils';

export interface StatusCheckFailedScreenProps {
  /** Swaps this screen for the loading state, so no busy state is needed here. */
  onRetry: () => void;
}

export const StatusCheckFailedScreen: React.FC<StatusCheckFailedScreenProps> = ({
  onRetry,
}) => {
  const {t} = useTheme();

  return (
    <SafeAreaView
      style={[styles.safe, {backgroundColor: t.surfaceContainer}]}
      edges={['top', 'bottom']}>
      <View style={styles.container}>
        <View style={[styles.iconCircle, {backgroundColor: t.warningContainer}]}>
          <Icon name="alert" size={34} color={t.warningInk} strokeWidth={1.9} />
        </View>

        <Text style={[styles.title, {color: t.textHeading}]}>
          Could not check your account
        </Text>

        <Text style={[styles.body, {color: t.textSecondary}]}>
          We could not reach Dshino to confirm your verification status. Check
          your connection and try again.
        </Text>

        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          style={[styles.button, {backgroundColor: t.brandAction}]}>
          <Text style={[styles.buttonText, {color: t.brandActionText}]}>
            Try again
          </Text>
        </Pressable>

        <Pressable
          onPress={confirmLogout}
          accessibilityRole="button"
          hitSlop={8}
          style={styles.logout}>
          <Text style={[styles.logoutText, {color: t.dangerInk}]}>Log out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 32,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  body: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  button: {
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
    paddingHorizontal: 36,
    borderRadius: radii.full,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  logout: {
    marginTop: 4,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
