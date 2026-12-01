/**
 * Wallet API Service
 * Handles all wallet and earnings-related API calls
 */

import apiClient, {ApiResponse} from './client';
import {API_ENDPOINTS} from '../../constants/api.constants';
import {
  WalletBalance,
  Transaction,
  Withdrawal,
  EarningsSummary,
} from '../../types/api.types';

/**
 * Get wallet balance
 */
export const getWalletBalance = async (): Promise<WalletBalance> => {
  const response = await apiClient.get<ApiResponse<WalletBalance>>(
    API_ENDPOINTS.WALLET_BALANCE,
  );
  return response.data.data;
};

/**
 * Get transactions with pagination
 */
export interface GetTransactionsParams {
  page?: number;
  limit?: number;
  /** CREDIT or DEBIT; omit for both. */
  type?: 'CREDIT' | 'DEBIT';
}

export interface TransactionsPage {
  transactions: Transaction[];
  /** Total matching the filter, across all pages. */
  total: number;
}

export const getTransactions = async (
  params: GetTransactionsParams = {},
): Promise<TransactionsPage> => {
  const response = await apiClient.get<any>(
    API_ENDPOINTS.WALLET_TRANSACTIONS,
    {params},
  );
  const body = response.data;

  // The controller spreads its paginated result onto the response, so the rows
  // sit at `data` and the count at `pagination`. Older builds returned the
  // array under `data.data`; reading the wrong one yields a silently empty
  // list, so accept both.
  const payload = body?.data;
  const transactions: Transaction[] = Array.isArray(payload)
    ? payload
    : payload?.data ?? [];

  const pagination = body?.pagination ?? payload?.pagination;

  return {
    transactions: transactions.map(toTransaction),
    total: Number(pagination?.total ?? transactions.length),
  };
};

/**
 * Normalises a wallet transaction row.
 *
 * The id is taken as-is: generating one client-side would change on every
 * fetch and break list keys. Missing amounts become 0; nothing else is
 * invented.
 */
const toTransaction = (row: any): Transaction => ({
  id: String(row?.id ?? ''),
  type: row?.type === 'DEBIT' ? 'DEBIT' : 'CREDIT',
  amount: Number(row?.amount ?? 0),
  description: row?.description ?? '',
  date: row?.date ?? row?.createdAt ?? '',
  balance: Number(row?.balanceAfter ?? row?.balance ?? 0),
});

/**
 * Request withdrawal
 */
export interface WithdrawalRequest {
  amount: number;
}

export const requestWithdrawal = async (
  data: WithdrawalRequest,
): Promise<Withdrawal> => {
  const response = await apiClient.post<ApiResponse<Withdrawal>>(
    API_ENDPOINTS.REQUEST_WITHDRAWAL,
    data,
  );
  return response.data.data;
};

/**
 * Get withdrawal history
 */
export const getWithdrawalHistory = async (): Promise<Withdrawal[]> => {
  const response = await apiClient.get<ApiResponse<Withdrawal[]>>(
    API_ENDPOINTS.WITHDRAWAL_HISTORY,
  );
  return response.data.data;
};

/**
 * Get earnings summary
 */
export interface GetEarningsSummaryParams {
  period: 'day' | 'week' | 'month' | 'year';
}

export const getEarningsSummary = async (
  params: GetEarningsSummaryParams,
): Promise<EarningsSummary> => {
  const response = await apiClient.get<ApiResponse<EarningsSummary>>(
    API_ENDPOINTS.EARNINGS_SUMMARY,
    {params},
  );
  return response.data.data;
};

export interface EarningsBreakdownRow {
  bookingNumber: string;
  serviceDate: string;
  customerName: string;
  serviceName: string;
  paymentMethod: string;
  serviceAmount: number;
  commissionRate: number;
  platformCommission: number;
  partnerShare: number;
  walletAdjustment: number;
  status: string;
}

export interface EarningsBreakdownResult {
  rows: EarningsBreakdownRow[];
  csv: string;
}

const parseCsvLine = (line: string): string[] => {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  return cells;
};

const parseBreakdownCsv = (csv: string): EarningsBreakdownRow[] => {
  const lines = csv
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);
  if (lines.length <= 1) {
    return [];
  }

  const headers = parseCsvLine(lines[0]).map(h => h.trim().toLowerCase());
  const idx = (needle: string) => headers.findIndex(h => h.includes(needle));

  const iBooking = idx('booking number');
  const iDate = idx('service date');
  const iCustomer = idx('customer name');
  const iService = idx('service name');
  const iMethod = idx('payment method');
  const iGross = idx('service amount');
  const iRate = idx('commission rate');
  const iComm = idx('platform commission');
  const iShare = idx('partner share');
  const iAdj = idx('wallet adjustment');
  const iStatus = idx('status');

  const numAt = (cells: string[], pos: number) => {
    if (pos < 0 || pos >= cells.length) {
      return 0;
    }
    const n = Number(cells[pos]);
    return Number.isFinite(n) ? n : 0;
  };
  const strAt = (cells: string[], pos: number) =>
    pos >= 0 && pos < cells.length ? cells[pos].trim() : '';

  return lines.slice(1).map(line => {
    const cells = parseCsvLine(line);
    return {
      bookingNumber: strAt(cells, iBooking),
      serviceDate: strAt(cells, iDate),
      customerName: strAt(cells, iCustomer),
      serviceName: strAt(cells, iService),
      paymentMethod: strAt(cells, iMethod),
      serviceAmount: numAt(cells, iGross),
      commissionRate: numAt(cells, iRate),
      platformCommission: numAt(cells, iComm),
      partnerShare: numAt(cells, iShare),
      walletAdjustment: numAt(cells, iAdj),
      status: strAt(cells, iStatus),
    };
  });
};

/**
 * Fetch granular per-job commission breakdown (backed by /earnings/breakdown/export?format=csv).
 */
export const getEarningsBreakdown = async (): Promise<EarningsBreakdownResult> => {
  const response = await apiClient.get<string>(
    API_ENDPOINTS.EARNINGS_BREAKDOWN_EXPORT,
    {
      params: {format: 'csv'},
      responseType: 'text',
    },
  );
  const csv = typeof response.data === 'string' ? response.data : '';
  return {
    rows: parseBreakdownCsv(csv),
    csv,
  };
};
