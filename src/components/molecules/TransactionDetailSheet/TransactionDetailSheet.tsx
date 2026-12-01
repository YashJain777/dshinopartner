/**
 * TransactionDetailSheet — full-detail bottom sheet when a partner taps a
 * truncated wallet transaction row.
 */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text} from '../../atoms/Text';
import {StatusChip} from '../../atoms/StatusChip';
import {ModalSheet} from '../ModalSheet';
import {useTheme} from '../../../hooks/useTheme';
import {radii} from '../../../theme/tokens';
import {numeric} from '../../../theme/textStyles';
import {formatMoney} from '../../../utils/format';
import {Transaction} from '../../../types/api.types';

export interface TransactionDetailSheetProps {
  transaction: Transaction | null;
  onClose: () => void;
}

const formatTimestamp = (raw?: string): string => {
  if (!raw) {
    return '—';
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    return raw;
  }
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const TransactionDetailSheet: React.FC<TransactionDetailSheetProps> = ({
  transaction,
  onClose,
}) => {
  const {t} = useTheme();
  const credit = transaction?.type === 'CREDIT';

  return (
    <ModalSheet
      visible={Boolean(transaction)}
      onClose={onClose}
      title="Transaction details"
      icon="wallet"
      primaryAction={{
        label: 'Close',
        onPress: onClose,
        tone: 'neutral',
      }}>
      {transaction ? (
        <View style={styles.content}>
          <View
            style={[
              styles.heroBox,
              {backgroundColor: t.surfaceContainer, borderColor: t.outline},
            ]}>
            <View style={styles.heroTop}>
              <Text
                style={[
                  numeric,
                  styles.amount,
                  {color: credit ? t.success : t.textHeading},
                ]}>
                {credit ? '+' : '−'}
                {formatMoney(transaction.amount)}
              </Text>
              <StatusChip
                label={credit ? 'Credited' : 'Debited'}
                icon={credit ? 'arrowDown' : 'arrowUp'}
                tone={credit ? 'success' : 'neutral'}
                size="sm"
              />
            </View>
            <Text style={[styles.description, {color: t.textPrimary}]}>
              {transaction.description || (credit ? 'Job credited' : 'Payout')}
            </Text>
          </View>

          <View style={[styles.metaList, {borderColor: t.outline}]}>
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, {color: t.textTertiary}]}>Date &amp; time</Text>
              <Text style={[numeric, styles.metaVal, {color: t.textPrimary}]}>
                {formatTimestamp(transaction.date)}
              </Text>
            </View>
            <View style={[styles.divider, {backgroundColor: t.outline}]} />
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, {color: t.textTertiary}]}>Balance after</Text>
              <Text style={[numeric, styles.metaVal, {color: t.textPrimary}]}>
                {formatMoney(transaction.balance)}
              </Text>
            </View>
            {transaction.id ? (
              <>
                <View style={[styles.divider, {backgroundColor: t.outline}]} />
                <View style={styles.metaRow}>
                  <Text style={[styles.metaLabel, {color: t.textTertiary}]}>Reference ID</Text>
                  <Text
                    style={[numeric, styles.metaValId, {color: t.textSecondary}]}
                    selectable>
                    {transaction.id}
                  </Text>
                </View>
              </>
            ) : null}
          </View>
        </View>
      ) : null}
    </ModalSheet>
  );
};

const styles = StyleSheet.create({
  content: {
    gap: 12,
  },
  heroBox: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  amount: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  metaList: {
    borderRadius: radii.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  metaVal: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
  },
  metaValId: {
    flex: 1,
    fontSize: 11,
    textAlign: 'right',
  },
  divider: {
    height: 1,
  },
});
