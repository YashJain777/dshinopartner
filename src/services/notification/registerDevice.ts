/**
 * Registers this device's push token with the backend.
 *
 * One place, called on login, on registration, on app launch with stored
 * credentials, and whenever FCM rotates the token — so the refresh path cannot
 * send a different shape from the login path.
 */

import {Platform} from 'react-native';
import {registerFcmToken} from '../api/settings.api';
import {getFcmToken} from '../../utils/fcm';
import {getOrCreateDeviceId} from '../../utils/device';
import {logger} from '../../utils/logger';
// Was a second '1.0.0' declared here. Two copies of the build version drift
// the moment one is bumped, and this one is what the backend records against
// the device — so a push-targeting-by-version query would have read a stale
// number while the update gate read the current one.
import {APP_VERSION} from '../../constants/app.constants';

export const registerDeviceForPush = async (): Promise<void> => {
  const deviceId = await getOrCreateDeviceId();
  const fcmToken = await getFcmToken(deviceId);

  await registerFcmToken({
    deviceId,
    fcmToken,
    platform: Platform.OS as 'android' | 'ios',
    appVersion: APP_VERSION,
  });

  logger.info('[Push] Device token registered');
};
