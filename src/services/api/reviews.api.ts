/**
 * Reviews API Service
 * Handles all reviews and ratings-related API calls
 */

import apiClient, {ApiResponse} from './client';
import {API_ENDPOINTS} from '../../constants/api.constants';
import {ReviewSummaryResponse} from '../../types/api.types';

export interface PartnerReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  isFlagged?: boolean;
  Customer?: {
    id: string;
    name?: string | null;
    profileImage?: string | null;
  } | null;
  Booking?: {
    id: string;
    bookingNumber?: string | null;
    scheduledDate?: string | null;
  } | null;
}

export interface GetReviewsParams {
  page?: number;
  limit?: number;
  rating?: number;
}

export interface ReviewsPage {
  reviews: PartnerReview[];
  page: number;
  total: number;
  totalPages: number;
}

/**
 * Get paginated partner reviews (optionally filtered by star rating).
 */
export const getReviews = async (
  params: GetReviewsParams = {},
): Promise<ReviewsPage> => {
  const response = await apiClient.get<any>(API_ENDPOINTS.REVIEWS, {params});
  const body = response.data;
  const payload = body?.data;
  const rows: any[] = Array.isArray(payload) ? payload : payload?.data ?? [];
  const pagination = body?.pagination ?? payload?.pagination ?? {};

  const reviews: PartnerReview[] = rows.map(row => ({
    id: String(row?.id ?? ''),
    rating: Number(row?.rating ?? 0),
    comment: row?.comment ?? '',
    createdAt: row?.createdAt ?? '',
    isFlagged: Boolean(row?.isFlagged),
    Customer: row?.Customer ?? null,
    Booking: row?.Booking ?? null,
  }));

  const page = Number(pagination.page ?? params.page ?? 1);
  const total = Number(pagination.total ?? reviews.length);
  const limit = Number(pagination.limit ?? params.limit ?? (reviews.length || 15));
  const totalPages = Number(
    pagination.totalPages ?? Math.max(1, Math.ceil(total / Math.max(limit, 1))),
  );

  return {reviews, page, total, totalPages};
};

/**
 * Get review summary and statistics
 */
export const getReviewSummary = async (): Promise<ReviewSummaryResponse> => {
  const response = await apiClient.get<ApiResponse<ReviewSummaryResponse>>(
    API_ENDPOINTS.REVIEW_SUMMARY,
  );
  return response.data.data;
};
