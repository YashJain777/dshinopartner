/**
 * CMS API Service
 * Fetches Partner CMS pages and FAQs with lightweight AsyncStorage caching
 * so legal docs and help content open immediately and stay available offline.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient, {ApiResponse} from './client';
import {API_ENDPOINTS, replaceUrlParams} from '../../constants/api.constants';

export interface CmsPageResponse {
  id: string;
  slug: string;
  title: string;
  content: string;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category?: string | null;
  audience: string;
  sortOrder: number;
  isActive: boolean;
}

export interface FaqListResponse {
  data: FaqItem[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

const CACHE_PREFIX = '@dshino_cms_';

const readCache = async <T>(key: string): Promise<T | null> => {
  try {
    const raw = await AsyncStorage.getItem(`${CACHE_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};

const writeCache = async <T>(key: string, value: T): Promise<void> => {
  try {
    await AsyncStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Cache write failures are non-fatal.
  }
};

/**
 * Fetch a partner CMS page by slug (e.g. 'partner-terms-and-conditions').
 * Falls back to cached copy if network fails.
 */
export const getPartnerCmsPage = async (slug: string): Promise<CmsPageResponse> => {
  const url = replaceUrlParams(API_ENDPOINTS.PARTNER_CMS_PAGE, {slug});
  try {
    const response = await apiClient.get<ApiResponse<CmsPageResponse>>(url);
    const page = response.data.data;
    if (page) {
      await writeCache(`page_${slug}`, page);
    }
    return page;
  } catch (err) {
    const cached = await readCache<CmsPageResponse>(`page_${slug}`);
    if (cached) {
      return cached;
    }
    throw err;
  }
};

/**
 * Read cached partner CMS page synchronously-like for instant initial render.
 */
export const getCachedPartnerCmsPage = (slug: string): Promise<CmsPageResponse | null> =>
  readCache<CmsPageResponse>(`page_${slug}`);

/**
 * Fetch all published partner CMS pages (`partner-*`).
 * Falls back to cached list on network error so Profile legal links still work offline.
 */
export const getPartnerCmsPages = async (): Promise<CmsPageResponse[]> => {
  try {
    const response = await apiClient.get<ApiResponse<CmsPageResponse[]>>(
      API_ENDPOINTS.PARTNER_CMS_PAGES,
    );
    const pages = Array.isArray(response.data.data) ? response.data.data : [];
    await writeCache('pages_list', pages);
    return pages;
  } catch (err) {
    const cached = await readCache<CmsPageResponse[]>('pages_list');
    if (cached) {
      return cached;
    }
    throw err;
  }
};

export const getCachedPartnerCmsPages = (): Promise<CmsPageResponse[] | null> =>
  readCache<CmsPageResponse[]>('pages_list');

/**
 * Fetch active partner FAQs (server enforces audience='partner', isActive=true).
 */
export const getPartnerFaqs = async (params?: {
  category?: string;
  search?: string;
  limit?: number;
}): Promise<FaqItem[]> => {
  const isUnfiltered = !params?.category && !params?.search;
  try {
    const response = await apiClient.get<FaqListResponse>(API_ENDPOINTS.PARTNER_FAQS, {
      params: {limit: params?.limit ?? 100, ...params},
    });
    const items = Array.isArray(response.data.data) ? response.data.data : [];
    if (isUnfiltered) {
      await writeCache('partner_faqs', items);
    }
    return items;
  } catch (err) {
    if (isUnfiltered) {
      const cached = await readCache<FaqItem[]>('partner_faqs');
      if (cached) {
        return cached;
      }
    }
    throw err;
  }
};

export const getCachedPartnerFaqs = (): Promise<FaqItem[] | null> =>
  readCache<FaqItem[]>('partner_faqs');

/**
 * Public CMS page fetch (for unauthenticated screens like Signup/Login).
 */
export const getPublicCmsPage = async (slug: string): Promise<CmsPageResponse> => {
  const url = replaceUrlParams(API_ENDPOINTS.CMS_PAGE, {slug});
  const response = await apiClient.get<ApiResponse<CmsPageResponse>>(url);
  return response.data.data;
};
