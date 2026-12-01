/**
 * Earnings — what the shift was worth, and what can leave the wallet.
 *
 * Two different numbers that are easy to confuse, so they are kept visually
 * apart: period earnings (what the work produced) and wallet balance (what is
 * actually withdrawable). A payout can be blocked by KYC while earnings keep
 * rising, and the screen has to make that legible rather than surprising.
 */

import React, {useCallback, useMemo, useState} from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Pressable,
  Alert,
  Linking,
  Share,
} from 'react-native';
import {Text} from '../../../../components/atoms/Text';
import {Icon, IconName} from '../../../../components/atoms/Icon';
import {StatusChip} from '../../../../components/atoms/StatusChip';
import {TextField} from '../../../../components/atoms/TextField';
import {SegmentedTabs} from '../../../../components/atoms/SegmentedTabs';
import {ModalSheet} from '../../../../components/molecules/ModalSheet';
import {TransactionDetailSheet} from '../../../../components/molecules/TransactionDetailSheet';
import {Transaction} from '../../../../types/api.types';
import {StatusTone} from '../../../../theme/jobStatus';
import {PayoutStatus, getSignedExportUrl} from '../../../../services/api/wallet.api';
import {ScreenContainer} from '../../../../components/layout/ScreenContainer';
import {
  ScreenHeader,
  HeaderIconButton,
} from '../../../../components/molecules/ScreenHeader';
import {useTheme} from '../../../../hooks/useTheme';
import {useScreenInsets} from '../../../../hooks/useScreenInsets';
import {useEarnings} from '../../../../hooks/useEarnings';
import {radii} from '../../../../theme/tokens';
import {numeric} from '../../../../theme/textStyles';
import {formatMoney} from '../../../../utils/format';
import {useFocusRefresh} from '../../../../hooks/useFocusRefresh';

type Period = 'day' | 'week' | 'month' | 'year';

const PERIODS: {key: Period; label: string}[] = [
  {key: 'day', label: 'Today'},
  {key: 'week', label: 'Week'},
  {key: 'month', label: 'Month'},
  {key: 'year', label: 'Year'},
];

const PAYOUT_CHIP: Record<PayoutStatus, {label: string; icon: IconName; tone: StatusTone}> = {
  PENDING: {label: 'Pending', icon: 'clock', tone: 'warning'},
  PROCESSING: {label: 'Processing', icon: 'clock', tone: 'info'},
  PROCESSED: {label: 'Paid', icon: 'check', tone: 'success'},
  COMPLETED: {label: 'Paid', icon: 'check', tone: 'success'},
  REJECTED: {label: 'Rejected', icon: 'close', tone: 'danger'},
  FAILED: {label: 'Failed', icon: 'alert', tone: 'danger'},
};

const MIN_PAYOUT = 100;
const MAX_PAYOUT = 50000;

interface EarningsScreenProps {
  navigation: any;
}

export const EarningsScreen: React.FC<EarningsScreenProps> = ({navigation}) => {
  const {t} = useTheme();
  const screenInsets = useScreenInsets();
  const {
    balance,
    availableBalance,
    pendingPayouts,
    stats,
    period,
    setPeriod,
    periodLabel,
    chartData,
    transactions,
    withdrawals,
    breakdown,
    breakdownCsv,
    loading,
    refreshing,
    isWithdrawing,
    refresh,
    withdraw,
    kycInfo,
    error,
  } = useEarnings();

  // Refetch whenever the partner comes back to this screen.
  useFocusRefresh(refresh);

  const payoutBlocked = Boolean(kycInfo && kycInfo.overallKycStatus !== 'APPROVED');

  /** Bars are drawn against the period's own peak, never a global maximum. */
  const peak = useMemo(
    () => chartData.reduce((max, d) => Math.max(max, d.value || 0), 0),
    [chartData],
  );

  const [payoutModalVisible, setPayoutModalVisible] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const onWithdraw = useCallback(() => {
    if (payoutBlocked) {
      Alert.alert(
        'Payouts are on hold',
        'Your KYC is not approved yet. Earnings keep accruing in the wallet and release automatically once it clears.',
        [
          {text: 'Later', style: 'cancel'},
          {
            text: 'Finish KYC',
            onPress: () => navigation.navigate('MainTabs', {screen: 'Profile'}),
          },
        ],
      );
      return;
    }
    if (availableBalance < MIN_PAYOUT) {
      Alert.alert(
        'Insufficient available balance',
        pendingPayouts > 0
          ? `Available to withdraw is ${formatMoney(availableBalance)} (${formatMoney(pendingPayouts)} is already in pending payouts). Minimum payout is ${formatMoney(MIN_PAYOUT)}.`
          : `Minimum payout amount is ${formatMoney(MIN_PAYOUT)}.`,
      );
      return;
    }
    setPayoutAmount(availableBalance.toFixed(2));
    setPayoutError(null);
    setPayoutModalVisible(true);
  }, [availableBalance, navigation, payoutBlocked, pendingPayouts]);

  const onConfirmPayout = useCallback(async () => {
    const num = Number(payoutAmount);
    if (!Number.isFinite(num) || num < MIN_PAYOUT) {
      setPayoutError(`Minimum payout is ${formatMoney(MIN_PAYOUT)}.`);
      return;
    }
    if (num > availableBalance) {
      setPayoutError(`Available balance is ${formatMoney(availableBalance)}.`);
      return;
    }
    if (num > MAX_PAYOUT) {
      setPayoutError(`Maximum single payout is ${formatMoney(MAX_PAYOUT)}.`);
      return;
    }

    try {
      setPayoutError(null);
      await withdraw(Number(num.toFixed(2)));
      setPayoutModalVisible(false);
      Alert.alert('Payout requested', `${formatMoney(num)} has been submitted to your bank account.`);
    } catch (err: any) {
      setPayoutError(err?.message || 'Could not request payout. Please try again.');
    }
  }, [availableBalance, payoutAmount, withdraw]);

  const onExportBreakdown = useCallback(async () => {
    if (!breakdownCsv) {
      Alert.alert('Nothing to export', 'No completed job breakdown is available yet.');
      return;
    }
    try {
      const url = await getSignedExportUrl('breakdown_csv');
      await Linking.openURL(url);
    } catch {
      try {
        await Share.share({
          title: 'Dshino Earnings Breakdown',
          message: breakdownCsv,
        });
      } catch (err: any) {
        Alert.alert('Export failed', err?.message || 'Could not export earnings breakdown.');
      }
    }
  }, [breakdownCsv]);

  return (
    <ScreenContainer backgroundColor={t.surfaceContainer}>
      <ScreenHeader
        title="Earnings"
        right={
          <HeaderIconButton
            icon="arrowDown"
            label="Transaction history"
            onPress={() => navigation.navigate('Transactions')}
          />
        }>
        <SegmentedTabs<Period>
          options={PERIODS}
          value={period}
          onChange={setPeriod}
        />
      </ScreenHeader>

      <ScrollView
        contentContainerStyle={[
          styles.body,
          {paddingBottom: screenInsets.tabContentPadding},
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={t.brand}
            colors={[t.brandAction]}
          />
        }>
        {error ? (
          <View
            style={[
              styles.banner,
              {backgroundColor: t.warningContainer, borderColor: t.warningBorder},
            ]}>
            <Icon name="info" size={18} color={t.warningInk} strokeWidth={2} />
            <Text style={[styles.bannerBody, {color: t.warningInk}]}>{error}</Text>
          </View>
        ) : null}

        {/* Period hero + chart */}
        <View style={[styles.card, {backgroundColor: t.surface, borderColor: t.outline}]}>
          <View style={styles.heroRow}>
            <View style={styles.heroText}>
              <Text style={[styles.eyebrow, {color: t.textTertiary}]}>
                {periodLabel.toUpperCase()}
              </Text>
              <Text style={[numeric, styles.hero, {color: t.textHeading}]}>
                {formatMoney(stats.periodEarnings)}
              </Text>
            </View>
            <View style={styles.heroMeta}>
              <Text style={[numeric, styles.heroMetaValue, {color: t.textSecondary}]}>
                {stats.periodJobs} {stats.periodJobs === 1 ? 'job' : 'jobs'}
              </Text>
              {stats.avgPerJob != null ? (
                <Text style={[numeric, styles.heroMetaSub, {color: t.textTertiary}]}>
                  {formatMoney(stats.avgPerJob)} avg
                </Text>
              ) : null}
            </View>
          </View>

          {chartData.length ? (
            <>
              <View style={styles.chart}>
                <View style={[styles.axis, {backgroundColor: t.outline}]} />
                {chartData.map(point => {
                  // A zero-height bar is invisible; a 2px stub says "nothing
                  // here" while keeping the day on the axis.
                  const ratio = peak > 0 ? point.value / peak : 0;
                  const height = point.value > 0 ? Math.max(ratio * 96, 6) : 2;
                  const isPeak = peak > 0 && point.value === peak;
                  return (
                    <View key={point.label} style={styles.barColumn}>
                      {isPeak ? (
                        <Text style={[numeric, styles.barValue, {color: t.textHeading}]}>
                          {point.amount}
                        </Text>
                      ) : null}
                      <View
                        style={[
                          styles.bar,
                          {
                            height,
                            backgroundColor:
                              point.value > 0 ? t.brandAction : t.outlineStrong,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.barLabel,
                          {color: isPeak ? t.textHeading : t.textTertiary},
                        ]}
                        numberOfLines={1}>
                        {point.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
              {peak === 0 ? (
                <Text style={[styles.chartNote, {color: t.textTertiary}]}>
                  Nothing earned in this period yet
                </Text>
              ) : null}
            </>
          ) : null}
        </View>

        {/* Wallet */}
        <View style={[styles.wallet, {backgroundColor: t.surfaceInverse}]}>
          <View style={styles.walletTop}>
            <View>
              <Text style={[styles.eyebrow, {color: t.textTertiary}]}>
                WALLET BALANCE
              </Text>
              <Text style={[numeric, styles.walletBalance, {color: t.textOnInverse}]}>
                {formatMoney(balance)}
              </Text>
            </View>
            <View style={styles.walletMeta}>
              <Text style={[styles.walletMetaLabel, {color: t.textTertiary}]}>
                Jobs all time
              </Text>
              <Text style={[numeric, styles.walletMetaValue, {color: t.brandInk}]}>
                {stats.totalJobs}
              </Text>
            </View>
          </View>

          {pendingPayouts > 0 ? (
            <View style={[styles.walletNote, {backgroundColor: t.surfaceElevated}]}>
              <Icon name="clock" size={15} color={t.brand} strokeWidth={2} />
              <Text style={[styles.walletNoteText, {color: t.textPrimary}]}>
                Available: {formatMoney(availableBalance)} ({formatMoney(pendingPayouts)} pending)
              </Text>
            </View>
          ) : null}

          {payoutBlocked ? (
            <View style={[styles.walletNote, {backgroundColor: t.surfaceElevated}]}>
              <Icon name="lock" size={15} color={t.warning} strokeWidth={2} />
              <Text style={[styles.walletNoteText, {color: t.textPrimary}]}>
                Payouts are on hold until your KYC is approved
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={onWithdraw}
            disabled={isWithdrawing}
            accessibilityRole="button"
            accessibilityState={{disabled: isWithdrawing}}
            style={[
              styles.payoutBtn,
              {backgroundColor: payoutBlocked ? t.surfaceElevated : t.brandAction},
            ]}>
            <Text
              style={[
                styles.payoutText,
                {color: payoutBlocked ? t.textTertiary : t.brandActionText},
              ]}>
              {isWithdrawing
                ? 'Requesting…'
                : payoutBlocked
                ? 'Payout unavailable'
                : 'Request payout'}
            </Text>
          </Pressable>
        </View>

        {/* Recent money */}
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, {color: t.textHeading}]}>
            Recent transactions
          </Text>
          <Pressable
            onPress={() => navigation.navigate('Transactions')}
            accessibilityRole="button">
            <Text style={[styles.sectionLink, {color: t.brandAction}]}>See all</Text>
          </Pressable>
        </View>

        {loading && !transactions.length ? (
          <View style={[styles.card, {backgroundColor: t.surface, borderColor: t.outline}]}>
            <View style={[styles.skelLine, {backgroundColor: t.outline, width: '58%'}]} />
            <View
              style={[styles.skelLine, {backgroundColor: t.surfaceContainer, width: '80%'}]}
            />
          </View>
        ) : transactions.length ? (
          <View style={[styles.list, {backgroundColor: t.surface, borderColor: t.outline}]}>
            {transactions.slice(0, 5).map((tx, i) => {
              const credit = tx.type === 'CREDIT';
              return (
                <View key={tx.id}>
                  {i > 0 ? (
                    <View style={[styles.divider, {backgroundColor: t.outline}]} />
                  ) : null}
                  <Pressable
                    onPress={() => setSelectedTx(tx)}
                    accessibilityRole="button"
                    style={styles.txRow}>
                    <View
                      style={[
                        styles.txIcon,
                        {
                          backgroundColor: credit
                            ? t.successContainer
                            : t.neutralContainer,
                        },
                      ]}>
                      <Icon
                        name={credit ? 'arrowDown' : 'arrowUp'}
                        size={16}
                        color={credit ? t.successInk : t.neutralInk}
                        strokeWidth={2.2}
                      />
                    </View>
                    <View style={styles.txText}>
                      <Text
                        style={[styles.txTitle, {color: t.textPrimary}]}
                        numberOfLines={1}>
                        {tx.description || (credit ? 'Job credited' : 'Payout')}
                      </Text>
                      <Text style={[numeric, styles.txDate, {color: t.textTertiary}]}>
                        {tx.date}
                      </Text>
                    </View>
                    <Text
                      style={[
                        numeric,
                        styles.txAmount,
                        {color: credit ? t.success : t.textPrimary},
                      ]}>
                      {credit ? '+' : '−'}
                      {formatMoney(tx.amount)}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={[styles.empty, {borderColor: t.outlineStrong}]}>
            <Icon name="wallet" size={24} color={t.textDisabled} />
            <Text style={[styles.emptyTitle, {color: t.textHeading}]}>
              No money has moved yet
            </Text>
            <Text style={[styles.emptyBody, {color: t.textSecondary}]}>
              Completed jobs credit your wallet automatically.
            </Text>
          </View>
        )}
        {/* Payout requests */}
        {withdrawals.length ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={[styles.sectionTitle, {color: t.textHeading}]}>
                Payout history
              </Text>
            </View>

            <View style={[styles.list, {backgroundColor: t.surface, borderColor: t.outline}]}>
              {withdrawals.slice(0, 5).map((item, i) => {
                const chip = PAYOUT_CHIP[item.status] ?? PAYOUT_CHIP.PENDING;
                const dateStr = item.createdAt
                  ? new Date(item.createdAt).toLocaleDateString()
                  : '';
                return (
                  <View key={item.id || `${dateStr}-${i}`}>
                    {i > 0 ? <View style={[styles.divider, {backgroundColor: t.outline}]} /> : null}
                    <View style={styles.breakdownRow}>
                      <View style={styles.txText}>
                        <Text style={[numeric, styles.txTitle, {color: t.textHeading}]}>
                          {formatMoney(item.amount)}
                        </Text>
                        <Text style={[numeric, styles.txDate, {color: t.textTertiary}]}>
                          {dateStr}
                          {item.rejectionReason ? ` • ${item.rejectionReason}` : ''}
                        </Text>
                      </View>
                      <StatusChip
                        label={chip.label}
                        icon={chip.icon}
                        tone={chip.tone}
                        size="sm"
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        {/* Commission breakdown */}
        {breakdown.length ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={[styles.sectionTitle, {color: t.textHeading}]}>
                Commission breakdown
              </Text>
              <Pressable onPress={onExportBreakdown} accessibilityRole="button">
                <Text style={[styles.sectionLink, {color: t.brandAction}]}>
                  Export CSV
                </Text>
              </Pressable>
            </View>

            <View style={[styles.list, {backgroundColor: t.surface, borderColor: t.outline}]}>
              {breakdown.slice(0, 5).map((item, i) => (
                <View key={`${item.bookingNumber}-${i}`}>
                  {i > 0 ? <View style={[styles.divider, {backgroundColor: t.outline}]} /> : null}
                  <View style={styles.breakdownRow}>
                    <View style={styles.txText}>
                      <Text style={[styles.txTitle, {color: t.textPrimary}]} numberOfLines={1}>
                        {item.serviceName || 'Job'} • #{item.bookingNumber}
                      </Text>
                      <Text style={[numeric, styles.txDate, {color: t.textTertiary}]}>
                        Gross {formatMoney(item.serviceAmount)} • Fee {item.commissionRate}% (
                        {formatMoney(item.platformCommission)})
                      </Text>
                    </View>
                    <Text style={[numeric, styles.txAmount, {color: t.success}]}>
                      {formatMoney(item.partnerShare)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>

      <ModalSheet
        visible={payoutModalVisible}
        onClose={() => setPayoutModalVisible(false)}
        title="Request payout"
        subtitle={`Available to withdraw: ${formatMoney(availableBalance)}`}
        icon="wallet"
        primaryAction={{
          label: isWithdrawing ? 'Requesting…' : 'Confirm payout',
          onPress: onConfirmPayout,
          loading: isWithdrawing,
          disabled: isWithdrawing,
        }}
        secondaryAction={{
          label: 'Cancel',
          onPress: () => setPayoutModalVisible(false),
          tone: 'neutral',
          disabled: isWithdrawing,
        }}>
        <TextField
          label="Amount (₹)"
          value={payoutAmount}
          onChangeText={val => {
            setPayoutAmount(val.replace(/[^0-9.]/g, ''));
            if (payoutError) {
              setPayoutError(null);
            }
          }}
          keyboardType="decimal-pad"
          placeholder={`Min ${MIN_PAYOUT}`}
          error={payoutError ?? undefined}
        />

        <View style={styles.quickAmounts}>
          {[250, 500, 1000]
            .filter(preset => preset <= availableBalance)
            .map(preset => (
              <Pressable
                key={preset}
                onPress={() => {
                  setPayoutAmount(String(preset));
                  setPayoutError(null);
                }}
                accessibilityRole="button"
                style={[
                  styles.quickChip,
                  {backgroundColor: t.surfaceContainer, borderColor: t.outline},
                ]}>
                <Text style={[numeric, styles.quickChipText, {color: t.textPrimary}]}>
                  {formatMoney(preset)}
                </Text>
              </Pressable>
            ))}
          <Pressable
            onPress={() => {
              setPayoutAmount(availableBalance.toFixed(2));
              setPayoutError(null);
            }}
            accessibilityRole="button"
            style={[
              styles.quickChip,
              {backgroundColor: t.brandContainer, borderColor: t.brandBorder},
            ]}>
            <Text style={[styles.quickChipText, {color: t.brandInk}]}>Max</Text>
          </Pressable>
        </View>
      </ModalSheet>

      <TransactionDetailSheet
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 12,
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  bannerBody: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroText: {
    gap: 3,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.66,
  },
  hero: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  heroMeta: {
    alignItems: 'flex-end',
    gap: 3,
  },
  heroMetaValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  heroMetaSub: {
    fontSize: 12,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    height: 130,
    paddingTop: 18,
  },
  axis: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 18,
    height: 1,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    height: '100%',
  },
  bar: {
    width: '100%',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  barValue: {
    fontSize: 10,
    fontWeight: '700',
  },
  barLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  chartNote: {
    fontSize: 11,
    textAlign: 'center',
  },
  wallet: {
    borderRadius: radii.lg,
    padding: 14,
    gap: 13,
  },
  walletTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  walletBalance: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.52,
    marginTop: 3,
  },
  walletMeta: {
    alignItems: 'flex-end',
    gap: 3,
  },
  walletMetaLabel: {
    fontSize: 11,
  },
  walletMetaValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  walletNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: radii.sm,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  walletNoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  payoutBtn: {
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payoutText: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.15,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '600',
  },
  list: {
    borderRadius: radii.lg,
    borderWidth: 1,
    paddingVertical: 4,
  },
  divider: {
    height: 1,
    marginHorizontal: 13,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  txIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txText: {
    flex: 1,
    minWidth: 0,
  },
  txTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  txDate: {
    fontSize: 11,
    marginTop: 1,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  skelLine: {
    height: 12,
    borderRadius: 6,
  },
  empty: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingVertical: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  emptyBody: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 11,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  quickAmounts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
