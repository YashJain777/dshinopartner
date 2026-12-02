/**
 * Root Navigator
 * Main navigation stack for the app
 */

import React, {useState, useEffect, useCallback} from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {MainTabNavigator} from './MainTabNavigator';
import {LiveJobScreen} from '../modules/jobs/screens/LiveJobScreen';
import {JobHistoryScreen} from '../modules/jobs/screens/JobHistoryScreen';
import {BookingDetailsScreen} from '../modules/jobs/screens/BookingDetailsScreen';
import {TransactionsScreen} from '../modules/earnings/screens/TransactionsScreen';
import {NotificationsScreen} from '../modules/dashboard/screens/NotificationsScreen';
import {TicketListScreen} from '../modules/support/screens/TicketListScreen/TicketListScreen';
import {CreateTicketScreen} from '../modules/support/screens/CreateTicketScreen/CreateTicketScreen';
import {TicketDetailsScreen} from '../modules/support/screens/TicketDetailsScreen/TicketDetailsScreen';
import {FaqScreen} from '../modules/support/screens/FaqScreen';
import {CmsPageScreen} from '../modules/profile/screens/CmsPageScreen';
import {ScheduleScreen} from '../modules/profile/screens/ScheduleScreen';
import {InventoryScreen} from '../modules/profile/screens/InventoryScreen';
import {JobTimelineScreen} from '../modules/jobs/screens/JobTimelineScreen';
import {PhotoEvidenceScreen} from '../modules/jobs/screens/PhotoEvidenceScreen';
import {SlotExpiredScreen} from '../modules/jobs/screens/SlotExpiredScreen';
import {GeofenceBlockedScreen} from '../modules/jobs/screens/GeofenceBlockedScreen';
import {CompleteJobScreen} from '../modules/jobs/screens/CompleteJobScreen';
import {JobSuccessScreen} from '../modules/jobs/screens/JobSuccessScreen';
import {SosConfirmScreen} from '../modules/jobs/screens/SosConfirmScreen';
import {KycOnboardingScreen} from '../modules/auth/screens/KycOnboardingScreen/KycOnboardingScreen';
import {getKycStatus} from '../services/api/kyc.api';
import {LoadingScreen} from '../components/molecules/LoadingScreen';
import {StatusCheckFailedScreen} from '../components/molecules/StatusCheckFailedScreen';
import {RootStackParamList} from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/** 'kyc' and 'unknown' both render instead of the stack, not inside it. */
type Gate = 'checking' | 'kyc' | 'unknown' | 'ready';

export const RootNavigator = () => {
  const [gate, setGate] = useState<Gate>('checking');

  /**
   * Decides between the KYC checklist and the app proper.
   *
   * A failed status read is its own state. It used to fall through to the
   * tabs, where every request 403s for an unapproved partner; treating it as
   * "needs KYC" instead is just as wrong the other way — one flaky request
   * put an already-approved partner on the upload checklist with no way out,
   * because this gate renders instead of the navigator. Neither guess is
   * safe, so 'unknown' says so and offers a retry.
   */
  const checkKyc = useCallback(async () => {
    try {
      const res = await getKycStatus();
      const approved = ['APPROVED', 'VERIFIED'].includes(
        String(res.overallKycStatus || '').toUpperCase(),
      );
      // Not started, no Aadhaar on file, or still under review — all of these
      // mean the partner belongs on the checklist, not in the tabs.
      const needsKyc = !approved || !res.textDetails?.aadhaarNumber;
      setGate(needsKyc ? 'kyc' : 'ready');
    } catch (err) {
      console.warn('Failed to check KYC status in RootNavigator:', err);
      setGate('unknown');
    }
  }, []);

  useEffect(() => {
    checkKyc();
  }, [checkKyc]);

  const retry = useCallback(() => {
    setGate('checking');
    checkKyc();
  }, [checkKyc]);

  if (gate === 'checking') {
    return <LoadingScreen message="Verifying status..." />;
  }

  if (gate === 'unknown') {
    return <StatusCheckFailedScreen onRetry={retry} />;
  }

  if (gate === 'kyc') {
    // Re-ask the server rather than assuming Done means approved. The
    // backend keeps a partner suspended until an admin signs off their
    // documents, so flipping this locally dropped them into tabs where every
    // request 403s — the Done button appeared to do nothing at all.
    return <KycOnboardingScreen onComplete={checkKyc} />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}>
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen name="ActiveJob" component={LiveJobScreen} />
      <Stack.Screen name="JobHistory" component={JobHistoryScreen} />
      <Stack.Screen name="BookingDetails" component={BookingDetailsScreen} />
      <Stack.Screen name="Transactions" component={TransactionsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="SupportTickets" component={TicketListScreen} />
      <Stack.Screen name="CreateTicket" component={CreateTicketScreen} />
      <Stack.Screen name="TicketDetails" component={TicketDetailsScreen} />
      <Stack.Screen name="Faqs" component={FaqScreen} />
      <Stack.Screen name="CmsPage" component={CmsPageScreen} />
      <Stack.Screen name="Schedule" component={ScheduleScreen} />
      <Stack.Screen name="Inventory" component={InventoryScreen} />
      <Stack.Screen name="JobTimeline" component={JobTimelineScreen} />
      <Stack.Screen name="PhotoEvidence" component={PhotoEvidenceScreen} />
      <Stack.Screen name="SlotExpired" component={SlotExpiredScreen} />
      <Stack.Screen name="GeofenceBlocked" component={GeofenceBlockedScreen} />
      <Stack.Screen name="CompleteJob" component={CompleteJobScreen} />
      <Stack.Screen name="JobSuccess" component={JobSuccessScreen} />
      <Stack.Screen name="SosConfirm" component={SosConfirmScreen} />
    </Stack.Navigator>
  );
};
