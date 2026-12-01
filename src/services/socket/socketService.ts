/**
 * Global Socket.IO client for Dshino Partner.
 *
 * Connects with the partner's JWT once authenticated, auto-joins `partner_<userId>`
 * via `join_my_room`, and dispatches typed real-time events to subscribed hooks/screens.
 */

import {io, Socket} from 'socket.io-client';
import {API_CONFIG} from '../../constants/api.constants';
import {logger} from '../../utils/logger';

export interface NewJobDispatchEvent {
  event: 'new_job_dispatch';
  bookingId: string;
  bookingNumber?: string;
  serviceName?: string;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
  netAmount?: number;
  timeoutSeconds?: number;
  dispatchedAt?: string;
}

export interface WalletUpdatedEvent {
  balance?: number;
  amount?: number;
  type?: 'CREDIT' | 'DEBIT';
  bookingId?: string;
  [key: string]: unknown;
}

export interface ClusterUpdatedEvent {
  event?: string;
  bookingId?: string;
  [key: string]: unknown;
}

export interface NewNotificationEvent {
  id?: string;
  title?: string;
  body?: string;
  type?: string;
  bookingId?: string;
  [key: string]: unknown;
}

export interface SocketEventMap {
  new_job_dispatch: NewJobDispatchEvent;
  wallet_updated: WalletUpdatedEvent;
  cluster_updated: ClusterUpdatedEvent;
  new_notification: NewNotificationEvent;
}

type EventKey = keyof SocketEventMap;
type Listener<K extends EventKey> = (payload: SocketEventMap[K]) => void;

const listeners: {[K in EventKey]: Set<Listener<K>>} = {
  new_job_dispatch: new Set(),
  wallet_updated: new Set(),
  cluster_updated: new Set(),
  new_notification: new Set(),
};

let socket: Socket | null = null;
let currentToken: string | null = null;

const getSocketBaseUrl = (): string =>
  API_CONFIG.BASE_URL.replace(/\/v1\/?$/, '');

const bindEvent = <K extends EventKey>(instance: Socket, event: K): void => {
  instance.on(event as string, (payload: SocketEventMap[K]) => {
    listeners[event].forEach(cb => {
      try {
        cb(payload);
      } catch (err) {
        logger.warn(`[Socket] Listener error for ${event}`, err);
      }
    });
  });
};

const bindListeners = (instance: Socket): void => {
  (Object.keys(listeners) as EventKey[]).forEach(event => {
    bindEvent(instance, event);
  });
};

export const connectSocket = (token: string): void => {
  if (!token) {
    return;
  }

  if (socket && currentToken === token) {
    if (!socket.connected) {
      socket.connect();
    }
    return;
  }

  disconnectSocket();
  currentToken = token;

  const instance = io(getSocketBaseUrl(), {
    auth: {token},
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 2000,
    reconnectionDelayMax: 15000,
  });

  instance.on('connect', () => {
    logger.log('[Socket] Connected:', instance.id);
    instance.emit('join_my_room');
  });

  instance.on('connect_error', err => {
    logger.warn('[Socket] Connection error:', err?.message || err);
  });

  instance.on('disconnect', reason => {
    logger.log('[Socket] Disconnected:', reason);
  });

  bindListeners(instance);
  socket = instance;
};

export const disconnectSocket = (): void => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
  currentToken = null;
};

export const isSocketConnected = (): boolean => Boolean(socket?.connected);

export const subscribeSocketEvent = <K extends EventKey>(
  event: K,
  listener: Listener<K>,
): (() => void) => {
  listeners[event].add(listener);
  return () => {
    listeners[event].delete(listener);
  };
};

export const joinBookingRoom = (bookingId: string): void => {
  if (socket?.connected && bookingId) {
    socket.emit('join_booking_room', bookingId);
  }
};

export const emitPartnerLocation = (
  lat: number,
  lng: number,
  bookingId?: string,
): void => {
  if (socket?.connected) {
    socket.emit('partner_location_update', {lat, lng, bookingId});
  }
};
