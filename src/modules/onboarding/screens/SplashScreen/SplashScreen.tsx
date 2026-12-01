/**
 * SplashScreen — Modern, domain-tailored launch screen for Dshino Partner.
 *
 * Built on `tokens.dark` to match the signed-out AuthLayout surface so there is
 * zero light-to-dark flash on transition. Uses native-driver animations for
 * staggered entrance, emblem sheen sweep, breathing brand halo, and live
 * workspace readiness steps.
 */

import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Image,
  Animated,
  Easing,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Text} from '../../../../components/atoms/Text';
import {Icon} from '../../../../components/atoms/Icon';
import {IconName} from '../../../../components/atoms/Icon/Icon.types';
import {tokens, radii} from '../../../../theme/tokens';
import {APP_VERSION} from '../../../../constants/app.constants';
import {SplashScreenProps} from './SplashScreen.types';

const t = tokens.dark;
const LOGO = require('../../../../assets/images/DShino_logo.png');

const PILLARS: ReadonlyArray<{icon: IconName; label: string}> = [
  {icon: 'car', label: 'Doorstep Care'},
  {icon: 'navigation', label: 'Live Routes'},
  {icon: 'wallet', label: 'Fast Payouts'},
];

const BOOT_STEPS = [
  'Syncing partner profile…',
  'Checking shift & route status…',
  'Ready for doorstep jobs',
] as const;

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  duration = 3000,
}) => {
  const {width} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const trackWidth = Math.min(width - 88, 260);

  const [stepIndex, setStepIndex] = useState(0);

  // Entrance & ambient animation values (all native-driver compatible)
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0.84)).current;

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const logoRise = useRef(new Animated.Value(18)).current;

  const textOpacity = useRef(new Animated.Value(0)).current;
  const textRise = useRef(new Animated.Value(14)).current;

  const pillarsOpacity = useRef(new Animated.Value(0)).current;
  const pillarsRise = useRef(new Animated.Value(12)).current;

  const footerOpacity = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const glowPulse = useRef(new Animated.Value(0)).current;
  const sheen = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const entrance = Animated.stagger(95, [
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 460,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(ringScale, {
          toValue: 1,
          tension: 42,
          friction: 9,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 56,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.spring(logoRise, {
          toValue: 0,
          tension: 52,
          friction: 9,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 360,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(textRise, {
          toValue: 0,
          tension: 52,
          friction: 9,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(pillarsOpacity, {
          toValue: 1,
          duration: 360,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(pillarsRise, {
          toValue: 0,
          tension: 52,
          friction: 9,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(footerOpacity, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    const progressAnim = Animated.timing(progress, {
      toValue: 1,
      duration: Math.max(duration - 160, 400),
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    });

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glowPulse, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const sheenAnim = Animated.sequence([
      Animated.delay(450),
      Animated.timing(sheen, {
        toValue: 1,
        duration: 850,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    entrance.start();
    progressAnim.start();
    pulseLoop.start();
    sheenAnim.start();

    const step1Timer = setTimeout(() => setStepIndex(1), Math.round(duration * 0.36));
    const step2Timer = setTimeout(() => setStepIndex(2), Math.round(duration * 0.72));
    const doneTimer = setTimeout(() => onComplete?.(), duration);

    return () => {
      clearTimeout(step1Timer);
      clearTimeout(step2Timer);
      clearTimeout(doneTimer);
      entrance.stop();
      progressAnim.stop();
      pulseLoop.stop();
      sheenAnim.stop();
    };
  }, [
    backdropOpacity,
    duration,
    footerOpacity,
    glowPulse,
    logoOpacity,
    logoRise,
    logoScale,
    onComplete,
    pillarsOpacity,
    pillarsRise,
    progress,
    ringScale,
    sheen,
    textOpacity,
    textRise,
  ]);

  const progressTranslateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-trackWidth, 0],
  });

  const pulseScale = glowPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1.08],
  });

  const pulseOpacity = glowPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 0.95],
  });

  const sheenTranslateX = sheen.interpolate({
    inputRange: [0, 1],
    outputRange: [-160, 160],
  });

  const isReadyStep = stepIndex === BOOT_STEPS.length - 1;

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: t.surface,
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, 24),
        },
      ]}>
      {/* Ambient automotive speed-lines & glows */}
      <Animated.View
        pointerEvents="none"
        style={[styles.ambientLayer, {opacity: backdropOpacity}]}>
        <View style={styles.topRightGlow} />
        <View style={styles.bottomLeftGlow} />
        <View style={styles.speedStripePrimary} />
        <View style={styles.speedStripeSecondary} />
      </Animated.View>

      {/* Top partner network status bar */}
      <Animated.View style={[styles.topBar, {opacity: backdropOpacity}]}>
        <View style={styles.liveChip}>
          <View style={[styles.liveDot, {backgroundColor: t.brand}]} />
          <Text style={[styles.liveChipText, {color: t.textSecondary}]}>
            PARTNER WORKSPACE
          </Text>
        </View>
      </Animated.View>

      {/* Center hero stage */}
      <View style={styles.centerStage}>
        {/* Concentric orbital rings & breathing brand halo */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.orbitalWrap,
            {opacity: backdropOpacity, transform: [{scale: ringScale}]},
          ]}>
          <View style={styles.outerRing} />
          <View style={styles.innerRing} />
          <Animated.View
            style={[
              styles.brandHalo,
              {opacity: pulseOpacity, transform: [{scale: pulseScale}]},
            ]}
          />
        </Animated.View>

        {/* Glass-framed emblem with crisp white inner plate & sheen */}
        <Animated.View
          style={[
            styles.emblemFrame,
            {
              opacity: logoOpacity,
              transform: [{translateY: logoRise}, {scale: logoScale}],
            },
          ]}>
          <View style={styles.emblemPlate}>
            <Image
              source={LOGO}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Dshino logo"
            />
            <Animated.View
              pointerEvents="none"
              style={[
                styles.sheenBeam,
                {transform: [{translateX: sheenTranslateX}, {rotate: '22deg'}]},
              ]}
            />
          </View>
        </Animated.View>

        {/* Wordmark + Partner badge + Tagline */}
        <Animated.View
          style={[
            styles.brandCopy,
            {opacity: textOpacity, transform: [{translateY: textRise}]},
          ]}>
          <View style={styles.titleRow}>
            <Text style={[styles.brandName, {color: t.textHeading}]}>
              Dshino
            </Text>
            <View
              style={[
                styles.partnerBadge,
                {
                  backgroundColor: t.brandContainer,
                  borderColor: t.brandBorder,
                },
              ]}>
              <Text style={[styles.partnerBadgeText, {color: t.brandInk}]}>
                PARTNER
              </Text>
            </View>
          </View>

          <Text style={[styles.tagline, {color: t.textSecondary}]}>
            Doorstep Vehicle Care &amp; Detailing
          </Text>
        </Animated.View>

        {/* Domain capability pills */}
        <Animated.View
          style={[
            styles.pillarsRow,
            {opacity: pillarsOpacity, transform: [{translateY: pillarsRise}]},
          ]}>
          {PILLARS.map(item => (
            <View
              key={item.label}
              style={[
                styles.pillarChip,
                {
                  backgroundColor: t.surfaceContainer,
                  borderColor: t.outline,
                },
              ]}>
              <Icon name={item.icon} size={14} color={t.brand} strokeWidth={1.9} />
              <Text style={[styles.pillarText, {color: t.textPrimary}]}>
                {item.label}
              </Text>
            </View>
          ))}
        </Animated.View>
      </View>

      {/* Bottom progress & live readiness status */}
      <Animated.View style={[styles.footer, {opacity: footerOpacity}]}>
        <View style={[styles.track, {width: trackWidth}]}>
          <Animated.View
            style={[
              styles.fill,
              {
                width: trackWidth,
                backgroundColor: t.brandAction,
                transform: [{translateX: progressTranslateX}],
              },
            ]}
          />
        </View>

        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusDot,
              {backgroundColor: isReadyStep ? t.success : t.brand},
            ]}
          />
          <Text
            style={[
              styles.loadingText,
              {color: isReadyStep ? t.successInk : t.textSecondary},
            ]}>
            {BOOT_STEPS[stepIndex]}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <Icon name="shield" size={13} color={t.textDisabled} strokeWidth={1.8} />
          <Text style={[styles.metaText, {color: t.textDisabled}]}>
            Verified Partner Network • v{APP_VERSION}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  ambientLayer: {
    ...StyleSheet.absoluteFill,
  },
  topRightGlow: {
    position: 'absolute',
    top: -110,
    right: -90,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(255, 107, 0, 0.1)',
  },
  bottomLeftGlow: {
    position: 'absolute',
    bottom: -130,
    left: -110,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(29, 78, 216, 0.08)',
  },
  speedStripePrimary: {
    position: 'absolute',
    top: '18%',
    left: -80,
    width: '140%',
    height: 1,
    backgroundColor: 'rgba(255, 138, 51, 0.09)',
    transform: [{rotate: '-14deg'}],
  },
  speedStripeSecondary: {
    position: 'absolute',
    top: '21%',
    left: -80,
    width: '140%',
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    transform: [{rotate: '-14deg'}],
  },
  topBar: {
    alignItems: 'center',
    paddingTop: 18,
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: 'rgba(20, 29, 46, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveChipText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  centerStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  orbitalWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  innerRing: {
    position: 'absolute',
    width: 204,
    height: 204,
    borderRadius: 102,
    borderWidth: 1,
    borderColor: 'rgba(255, 138, 51, 0.18)',
  },
  brandHalo: {
    width: 162,
    height: 162,
    borderRadius: 81,
    backgroundColor: 'rgba(255, 107, 0, 0.14)',
  },
  emblemFrame: {
    padding: 6,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 138, 51, 0.28)',
    shadowColor: '#FF6B00',
    shadowOpacity: 0.32,
    shadowRadius: 26,
    shadowOffset: {width: 0, height: 10},
    elevation: 14,
  },
  emblemPlate: {
    width: 108,
    height: 108,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    overflow: 'hidden',
  },
  logo: {
    width: 88,
    height: 88,
  },
  sheenBeam: {
    position: 'absolute',
    top: -30,
    width: 42,
    height: 180,
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
  },
  brandCopy: {
    alignItems: 'center',
    marginTop: 26,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  partnerBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  partnerBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  tagline: {
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  pillarsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
  },
  pillarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  pillarText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingBottom: 20,
    gap: 12,
  },
  track: {
    height: 4,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.full,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
});
