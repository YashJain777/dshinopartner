/**
 * CmsPageScreen — full-screen reader for Partner legal & policy CMS pages.
 * Uses stale-while-revalidate caching so previously viewed pages open instantly.
 */

import React, {useCallback, useEffect, useState} from 'react';
import {RefreshControl, StyleSheet, View} from 'react-native';
import {RouteProp} from '@react-navigation/native';
import {Text} from '../../../../components/atoms/Text';
import {ScreenContainer} from '../../../../components/layout/ScreenContainer';
import {ScreenHeader} from '../../../../components/molecules/ScreenHeader';
import {LoadingScreen} from '../../../../components/molecules/LoadingScreen';
import {ErrorScreen} from '../../../../components/molecules/ErrorScreen';
import {HtmlContent} from '../../../../components/common/HtmlContent';
import {useTheme} from '../../../../hooks/useTheme';
import {useScreenInsets} from '../../../../hooks/useScreenInsets';
import {RootStackParamList} from '../../../../navigation/types';
import {
  CmsPageResponse,
  getCachedPartnerCmsPage,
  getPartnerCmsPage,
} from '../../../../services/api/cms.api';
import {formatCmsDate} from '../../../../utils/cms.utils';
import {radii} from '../../../../theme/tokens';

interface CmsPageScreenProps {
  navigation: any;
  route: RouteProp<RootStackParamList, 'CmsPage'>;
}

export const CmsPageScreen: React.FC<CmsPageScreenProps> = ({navigation, route}) => {
  const {slug, title: initialTitle} = route.params;
  const {t} = useTheme();
  const screenInsets = useScreenInsets();

  const [page, setPage] = useState<CmsPageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPage = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setError(null);
      }

      try {
        const data = await getPartnerCmsPage(slug);
        setPage(data);
        setError(null);
      } catch (err: any) {
        if (!page) {
          setError(err?.response?.data?.message || 'Unable to load this page.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [slug, page],
  );

  useEffect(() => {
    let active = true;
    const init = async () => {
      const cached = await getCachedPartnerCmsPage(slug);
      if (active && cached) {
        setPage(cached);
        setLoading(false);
      }
      if (active) {
        fetchPage(false);
      }
    };
    init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const rawTitle = page?.title || initialTitle || 'Policy';
  const title = rawTitle.replace(/^service\s+partner\s+/i, '').trim() || rawTitle;
  const updatedLabel = formatCmsDate(page?.updatedAt);
  const hasContent = Boolean(page?.content?.trim());

  if (loading && !page) {
    return <LoadingScreen message={`Loading ${title.toLowerCase()}...`} />;
  }

  if (error && !page) {
    return (
      <ScreenContainer>
        <ScreenHeader title={title} onBack={() => navigation.goBack()} />
        <ErrorScreen message={error} onRetry={() => fetchPage(false)} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      scrollable
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => fetchPage(true)}
          tintColor={t.brandAction}
        />
      }
      contentContainerStyle={{paddingBottom: screenInsets.bottom + 32}}>
      <ScreenHeader
        title={title}
        subtitle={updatedLabel ? `Last updated ${updatedLabel}` : undefined}
        onBack={() => navigation.goBack()}
      />
      <View style={styles.contentWrap}>
        <View style={[styles.card, {backgroundColor: t.surface, borderColor: t.outline}]}>
          {hasContent ? (
            <HtmlContent html={page?.content} />
          ) : (
            <Text style={[styles.empty, {color: t.textTertiary}]}>
              No content published yet.
            </Text>
          )}
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  contentWrap: {
    padding: 16,
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 16,
  },
  empty: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 24,
  },
});
