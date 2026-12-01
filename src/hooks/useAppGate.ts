/**
 * App Gate Hook
 *
 * Checks startup config on launch and on foreground resume (throttled) so
 * long-lived background sessions still respect maintenance mode and forced
 * updates. Distinguishes mandatory updates (`forceUpdate === true`) from
 * optional/recommended updates (`updateRequired && !forceUpdate`).
 */

import {useState, useEffect, useCallback, useRef} from 'react';
import {AppState, AppStateStatus} from 'react-native';
import {getAppConfig, AppConfig} from '../services/api/appConfig.api';
import {logger} from '../utils/logger';

export type AppGateStatus =
  | 'CHECKING'
  | 'OK'
  | 'UPDATE_REQUIRED'
  | 'UPDATE_RECOMMENDED'
  | 'MAINTENANCE';

export interface UseAppGateReturn {
  status: AppGateStatus;
  config: AppConfig | null;
  recheck: () => Promise<void>;
  dismissUpdate: () => void;
}

const RECHECK_COOLDOWN_MS = 5 * 60 * 1000;

export const resolveAppGateStatus = (config: {
  maintenanceMode: boolean;
  updateRequired: boolean;
  forceUpdate?: boolean;
}): Exclude<AppGateStatus, 'CHECKING'> => {
  if (config.maintenanceMode) {
    return 'MAINTENANCE';
  }
  if (config.updateRequired) {
    return config.forceUpdate === false ? 'UPDATE_RECOMMENDED' : 'UPDATE_REQUIRED';
  }
  return 'OK';
};

export const useAppGate = (): UseAppGateReturn => {
  const [status, setStatus] = useState<AppGateStatus>('CHECKING');
  const [config, setConfig] = useState<AppConfig | null>(null);

  const mountedRef = useRef(true);
  const lastCheckAtRef = useRef(0);
  const dismissedOptionalRef = useRef(false);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const runCheck = useCallback(async (showChecking: boolean) => {
    if (showChecking && mountedRef.current) {
      setStatus('CHECKING');
    }

    try {
      const result = await getAppConfig();
      if (!mountedRef.current) {
        return;
      }

      lastCheckAtRef.current = Date.now();
      setConfig(result);

      const nextStatus = resolveAppGateStatus(result);
      if (nextStatus === 'UPDATE_RECOMMENDED' && dismissedOptionalRef.current) {
        setStatus('OK');
        return;
      }
      setStatus(nextStatus);
    } catch (err) {
      if (!mountedRef.current) {
        return;
      }
      // Fail open so a config outage never locks active partners out of jobs.
      logger.warn('[AppGate] Config check failed, continuing', err);
      setStatus('OK');
    }
  }, []);

  const recheck = useCallback(() => runCheck(true), [runCheck]);

  const dismissUpdate = useCallback(() => {
    dismissedOptionalRef.current = true;
    setStatus('OK');
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    runCheck(true);

    const subscription = AppState.addEventListener('change', nextState => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;

      if (prev.match(/inactive|background/) && nextState === 'active') {
        const elapsed = Date.now() - lastCheckAtRef.current;
        if (elapsed >= RECHECK_COOLDOWN_MS) {
          runCheck(false);
        }
      }
    });

    return () => {
      mountedRef.current = false;
      subscription.remove();
    };
  }, [runCheck]);

  return {status, config, recheck, dismissUpdate};
};
