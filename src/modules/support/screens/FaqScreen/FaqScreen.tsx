/**
 * FaqScreen — Partner Help Center with search, category filter chips,
 * expandable FAQ accordion, and direct Support Ticket escalation.
 */

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {Text} from '../../../../components/atoms/Text';
import {Icon} from '../../../../components/atoms/Icon';
import {TextField} from '../../../../components/atoms/TextField';
import {ScreenContainer} from '../../../../components/layout/ScreenContainer';
import {ScreenHeader} from '../../../../components/molecules/ScreenHeader';
import {LoadingScreen} from '../../../../components/molecules/LoadingScreen';
import {ErrorScreen} from '../../../../components/molecules/ErrorScreen';
import {HtmlContent} from '../../../../components/common/HtmlContent';
import {useTheme} from '../../../../hooks/useTheme';
import {useScreenInsets} from '../../../../hooks/useScreenInsets';
import {
  FaqItem,
  getCachedPartnerFaqs,
  getPartnerFaqs,
} from '../../../../services/api/cms.api';
import {stripHtmlTags} from '../../../../utils/cms.utils';
import {radii} from '../../../../theme/tokens';

interface FaqScreenProps {
  navigation: any;
}

export const FaqScreen: React.FC<FaqScreenProps> = ({navigation}) => {
  const {t} = useTheme();
  const screenInsets = useScreenInsets();

  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadFaqs = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setError(null);
    }

    try {
      const items = await getPartnerFaqs();
      setFaqs(items);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load FAQs.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const cached = await getCachedPartnerFaqs();
      if (active && cached?.length) {
        setFaqs(cached);
        setLoading(false);
      }
      if (active) {
        loadFaqs(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [loadFaqs]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    faqs.forEach(item => {
      if (item.category?.trim()) {
        set.add(item.category.trim());
      }
    });
    return ['All', ...Array.from(set)];
  }, [faqs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faqs.filter(item => {
      const cat = item.category?.trim() || 'General';
      if (selectedCategory !== 'All' && cat !== selectedCategory) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.question.toLowerCase().includes(q) ||
        stripHtmlTags(item.answer).toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q)
      );
    });
  }, [faqs, search, selectedCategory]);

  if (loading && !faqs.length) {
    return <LoadingScreen message="Loading FAQs..." />;
  }

  if (error && !faqs.length) {
    return (
      <ScreenContainer>
        <ScreenHeader title="FAQs" onBack={() => navigation.goBack()} />
        <ErrorScreen message={error} onRetry={() => loadFaqs(false)} />
      </ScreenContainer>
    );
  }

  const renderItem = ({item}: {item: FaqItem}) => {
    const expanded = expandedId === item.id;
    return (
      <Pressable
        onPress={() => setExpandedId(expanded ? null : item.id)}
        accessibilityRole="button"
        accessibilityState={{expanded}}
        style={[
          styles.card,
          {
            backgroundColor: t.surface,
            borderColor: expanded ? t.brandAction : t.outline,
          },
        ]}>
        <View style={styles.questionRow}>
          <Text style={[styles.question, {color: t.textHeading}]}>
            {item.question}
          </Text>
          <View style={expanded ? styles.chevronUp : undefined}>
            <Icon name="chevronDown" size={18} color={t.textTertiary} strokeWidth={2} />
          </View>
        </View>
        {expanded ? (
          <View style={[styles.answerWrap, {borderTopColor: t.outline}]}>
            <HtmlContent html={item.answer} baseFontSize={13.5} />
          </View>
        ) : null}
      </Pressable>
    );
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title="FAQs"
        subtitle="Quick answers for partners"
        onBack={() => navigation.goBack()}>
        <View style={styles.searchWrap}>
          <TextField
            value={search}
            onChangeText={setSearch}
            placeholder="Search questions..."
            returnKeyType="search"
            rightIcon={search ? 'close' : undefined}
            rightIconLabel="Clear search"
            onRightIconPress={search ? () => setSearch('') : undefined}
          />
        </View>
        {categories.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}>
            {categories.map(cat => {
              const active = selectedCategory === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  accessibilityRole="button"
                  accessibilityState={{selected: active}}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? t.brandAction : t.surfaceContainer,
                      borderColor: active ? t.brandAction : t.outline,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.chipText,
                      {color: active ? t.brandActionText : t.textSecondary},
                    ]}>
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </ScreenHeader>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={[
          styles.list,
          {paddingBottom: screenInsets.bottom + 24},
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadFaqs(true)}
            tintColor={t.brandAction}
          />
        }
        ListEmptyComponent={
          <View style={[styles.emptyCard, {backgroundColor: t.surface, borderColor: t.outline}]}>
            <Text style={[styles.emptyTitle, {color: t.textHeading}]}>
              No matching questions
            </Text>
            <Text style={[styles.emptyBody, {color: t.textTertiary}]}>
              Try another keyword or raise a support ticket below.
            </Text>
          </View>
        }
        ListFooterComponent={
          <View style={[styles.footerCard, {backgroundColor: t.surface, borderColor: t.outline}]}>
            <View style={styles.footerCopy}>
              <Text style={[styles.footerTitle, {color: t.textHeading}]}>
                Still need help?
              </Text>
              <Text style={[styles.footerSub, {color: t.textTertiary}]}>
                Our partner support desk is ready to assist you.
              </Text>
            </View>
            <Pressable
              onPress={() => navigation.navigate('CreateTicket')}
              accessibilityRole="button"
              style={[styles.footerBtn, {backgroundColor: t.brandAction}]}>
              <Text style={[styles.footerBtnText, {color: t.brandActionText}]}>
                Raise ticket
              </Text>
            </Pressable>
          </View>
        }
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  searchWrap: {
    marginTop: 4,
  },
  chipRow: {
    gap: 8,
    paddingTop: 10,
    paddingBottom: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    padding: 16,
    gap: 10,
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 14,
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  question: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  chevronUp: {
    transform: [{rotate: '180deg'}],
  },
  answerWrap: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  emptyCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  emptyBody: {
    fontSize: 13,
    textAlign: 'center',
  },
  footerCard: {
    marginTop: 8,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerCopy: {
    flex: 1,
    gap: 2,
  },
  footerTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  footerSub: {
    fontSize: 12,
  },
  footerBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radii.md,
  },
  footerBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
