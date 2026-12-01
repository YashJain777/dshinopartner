/**
 * Confirmed log-out, for the screens that sit outside the tab stack.
 *
 * ProfileScreen has its own modal for this. The KYC gate and the status-check
 * failure screen render instead of the navigator, so they cannot reach it —
 * and they are the two screens where logging out is the only way out. Both
 * use this rather than keeping a copy of the same confirm each.
 */

import {Alert} from 'react-native';
import {useAuthStore} from '../store/auth.store';

export const confirmLogout = (): void => {
  Alert.alert('Log out?', 'Your saved details and uploads are kept.', [
    {text: 'Cancel', style: 'cancel'},
    {
      text: 'Log out',
      style: 'destructive',
      onPress: async () => {
        try {
          await useAuthStore.getState().logout();
        } catch (err: any) {
          Alert.alert('Could not log out', err?.message || 'Please try again.');
        }
      },
    },
  ]);
};
