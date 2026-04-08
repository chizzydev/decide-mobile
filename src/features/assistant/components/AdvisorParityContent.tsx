import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, router, useLocalSearchParams } from 'expo-router'
import { Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { decide } from '@/api/agent'
import {
  ANDROID_BRANDS,
  BUDGET_TIERS,
  PRIORITY_OPTIONS,
  STORE_LABELS,
  USAGE_OPTIONS,
} from '@/constants/assistant'
import { theme } from '@/constants/theme'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { AppWordmark } from '@/components/layout/AppWordmark'
import { ShellAccountMenu } from '@/components/layout/ShellAccountMenu'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { ScoreBarGroup } from '@/components/phone/ScoreBarGroup'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { useAssistant } from '@/features/assistant/hooks/useAssistant'
import { useCompareStore } from '@/features/compare/state/compare-store'
import { useAuthStore } from '@/store/auth-store'
import type {
  AgentAmbiguousResponse,
  AgentPresentation,
  AgentPresentationAction,
  AgentPresentationPhoneItem,
  AgentSuccessResponse,
  RecommendationResult,
  ScoredPhone,
} from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'
import { getMatchColor } from '@/utils/matchTone'

type AssistantMode = 'guided' | 'agent'

const getMatchTone = (matchPercentage: number): string => {
  if (matchPercentage >= 90) return 'Excellent match'
  if (matchPercentage >= 80) return 'Strong match'
  if (matchPercentage >= 70) return 'Good fit'
  return 'Possible fit'
}

const getPrimaryDisplayPrice = (phone: ScoredPhone): number | null =>
  phone.lowest_price_ngn ?? null

const getBudgetStatus = (
  result: RecommendationResult,
  phone: ScoredPhone
): {
  isFallback: boolean
  isAboveBudget: boolean
  overBudgetAmount: number | null
} => {
  const budget = result.preferences.budget_max
  const price = getPrimaryDisplayPrice(phone)
  const isFallback =
    result.recommendation_meta.recommendation_type === 'best_available'

  if (price == null || price <= budget) {
    return {
      isFallback,
      isAboveBudget: false,
      overBudgetAmount: null,
    }
  }

  return {
    isFallback,
    isAboveBudget: true,
    overBudgetAmount: price - budget,
  }
}

const getResultsHeading = (result: RecommendationResult) => {
  const isFallback =
    result.recommendation_meta.recommendation_type === 'best_available'
  const brand =
    result.preferences.brand_preference !== 'any'
      ? result.preferences.brand_preference
      : null
  const usage = result.preferences.usage_type
  const budget = result.preferences.budget_max

  if (isFallback) {
    const brandText = brand ? `${brand} ` : ''

    return {
      eyebrow: 'Closest viable option',
      title: `No strong ${brandText}phone fits cleanly under ${formatFullNaira(budget)}`,
      subtitle: `Your stricter filters${usage ? ` for ${usage}` : ''} removed the easier options, so this is the closest credible fallback rather than a clean best-fit match.`,
    }
  }

  return {
    eyebrow: 'Your results',
    title:
      result.recommendations.length === 1
        ? 'Your best match'
        : `Your top ${Math.min(3, result.recommendations.length)} matches`,
    subtitle: `Ranked by how well they fit your priorities${usage ? ` for ${usage}` : ''}.`,
  }
}

const SectionEyebrow = ({ children }: { children: string }) => (
  <Text
    style={{
      color: theme.colors.inkMuted,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    }}
  >
    {children}
  </Text>
)

const SectionHeading = ({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
}) => (
  <View style={{ gap: 4 }}>
    {eyebrow ? <SectionEyebrow>{eyebrow}</SectionEyebrow> : null}
    <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
      {title}
    </Text>
    {subtitle ? (
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        {subtitle}
      </Text>
    ) : null}
  </View>
)

const StepDots = ({
  current,
  total,
}: {
  current: number
  total: number
}) => (
  <View
    accessibilityRole="progressbar"
    accessibilityValue={{ min: 1, max: total, now: current }}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
  >
    {Array.from({ length: total }).map((_, index) => {
      const stepNumber = index + 1
      const isCompleted = stepNumber < current
      const isActive = stepNumber === current

      return (
        <View
          key={stepNumber}
          style={{
            width: isActive ? 16 : 6,
            height: 6,
            borderRadius: theme.radii.pill,
            backgroundColor: isActive
              ? theme.colors.accentBrand
              : isCompleted
                ? '#5EEAD4'
                : theme.colors.strokeStrong,
          }}
        />
      )
    })}
  </View>
)

const ModeToggle = ({
  mode,
  onChange,
}: {
  mode: AssistantMode
  onChange: (mode: AssistantMode) => void
}) => (
  <View
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      padding: 4,
      borderRadius: theme.radii.xl,
      borderWidth: 1,
      borderColor: theme.colors.stroke,
      backgroundColor: theme.colors.surface,
    }}
  >
    {(['guided', 'agent'] as const).map((item) => {
      const active = mode === item

      return (
        <Pressable
          key={item}
          onPress={() => onChange(item)}
          style={{ flex: 1 }}
        >
          <View
            style={{
              minHeight: 34,
              minWidth: 84,
              borderRadius: theme.radii.lg,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? theme.colors.accentBrand : 'transparent',
              paddingHorizontal: theme.spacing.sm,
            }}
          >
            <Text
              style={{
                color: active ? '#FFFFFF' : theme.colors.inkSoft,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              {item === 'guided' ? 'Guided' : 'AI Agent'}
            </Text>
          </View>
        </Pressable>
      )
    })}
  </View>
)

const SelectorCard = ({
  icon,
  label,
  description,
  onPress,
}: {
  icon?: string
  label: string
  description: string
  onPress: () => void
}) => (
  <Pressable onPress={onPress}>
    {({ pressed }) => (
      <SurfaceCard style={{ gap: theme.spacing.xs, opacity: pressed ? 0.96 : 1 }}>
        {icon ? (
          <Text
            style={{
              color: theme.colors.accentBrand,
              fontSize: 12,
              fontWeight: '800',
              textTransform: 'uppercase',
            }}
          >
            {icon}
          </Text>
        ) : null}
        <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
          {label}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 21 }}>
          {description}
        </Text>
      </SurfaceCard>
    )}
  </Pressable>
)

const DetailList = ({
  title,
  items,
}: {
  title: string
  items: string[]
}) => {
  const [open, setOpen] = useState(false)

  if (items.length === 0) return null

  return (
    <SurfaceCard padded={false} style={{ overflow: 'hidden' }}>
      <Pressable onPress={() => setOpen((value) => !value)}>
        {({ pressed }) => (
          <View
            style={{
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: pressed ? theme.colors.surface : theme.colors.surfaceHigh,
            }}
          >
            <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
              {title}
            </Text>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>
              {open ? 'Hide' : 'Show'}
            </Text>
          </View>
        )}
      </Pressable>

      {open ? (
        <View
          style={{
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
            gap: 8,
          }}
        >
          {items.map((item) => (
            <Text key={item} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              - {item}
            </Text>
          ))}
        </View>
      ) : null}
    </SurfaceCard>
  )
}

const ChoiceBullet = ({ children }: { children: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.xs }}>
    <View
      style={{
        width: 5,
        height: 5,
        borderRadius: theme.radii.pill,
        backgroundColor: theme.colors.accentBrand,
        marginTop: 7,
      }}
    />
    <Text style={{ flex: 1, color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
      {children}
    </Text>
  </View>
)

const GuidedOsCard = ({
  eyebrow,
  label,
  description,
  traits,
  pathHint,
  onPress,
}: {
  eyebrow: string
  label: string
  description: string
  traits: string[]
  pathHint: string
  onPress: () => void
}) => (
  <Pressable onPress={onPress}>
    {({ pressed }) => (
      <SurfaceCard
        style={{
          gap: theme.spacing.md,
          borderColor: pressed ? theme.colors.accentBrand : theme.colors.stroke,
          backgroundColor: pressed ? theme.colors.accentSubtle : theme.colors.surface,
          opacity: pressed ? 0.97 : 1,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: theme.spacing.md,
          }}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Text
              style={{
                color: theme.colors.accentBrand,
                fontSize: 12,
                fontWeight: '800',
                letterSpacing: 0.4,
                textTransform: 'uppercase',
              }}
            >
              {eyebrow}
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 21, fontWeight: '800' }}>
              {label}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 21 }}>
              {description}
            </Text>
          </View>

          <View
            style={{
              minWidth: 58,
              borderRadius: theme.radii.pill,
              backgroundColor: theme.colors.surfaceHigh,
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: 6,
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                color: theme.colors.inkMuted,
                fontSize: 11,
                fontWeight: '800',
                textTransform: 'uppercase',
              }}
            >
              {pathHint}
            </Text>
          </View>
        </View>

        <View style={{ gap: theme.spacing.xs }}>
          {traits.map((trait) => (
            <ChoiceBullet key={trait}>{trait}</ChoiceBullet>
          ))}
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: theme.spacing.sm,
            borderTopWidth: 1,
            borderTopColor: theme.colors.stroke,
            paddingTop: theme.spacing.sm,
          }}
        >
          <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>
            {pathHint}
          </Text>
          <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '800' }}>
            Choose {label}
          </Text>
        </View>
      </SurfaceCard>
    )}
  </Pressable>
)

const HomeShortcutCard = ({
  eyebrow,
  badgeLabel,
  title,
  description,
  actionLabel,
  tone,
  onPress,
  compact = false,
}: {
  eyebrow: string
  badgeLabel: string
  title: string
  description: string
  actionLabel: string
  tone: 'brands' | 'saved' | 'alerts' | 'account'
  onPress: () => void
  compact?: boolean
}) => {
  const toneStyles = {
    brands: {
      cardBackground: '#F4FFFD',
      borderColor: '#BFE8E2',
      badgeBackground: '#CCFBF1',
      badgeText: theme.colors.accentBrand,
    },
    saved: {
      cardBackground: '#FBFEFE',
      borderColor: '#D6EEE9',
      badgeBackground: '#DFF7F2',
      badgeText: theme.colors.accentBrand,
    },
    alerts: {
      cardBackground: '#F8FFFE',
      borderColor: '#CDEBE4',
      badgeBackground: '#D8F5EE',
      badgeText: theme.colors.accentBrand,
    },
    account: {
      cardBackground: theme.colors.surface,
      borderColor: '#D7E4E1',
      badgeBackground: '#E7F5F2',
      badgeText: theme.colors.ink,
    },
  }[tone]

  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      {({ pressed }) => (
        <SurfaceCard
          style={{
            minHeight: compact ? 148 : 158,
            justifyContent: 'space-between',
            gap: compact ? theme.spacing.xs : theme.spacing.sm,
            opacity: pressed ? 0.97 : 1,
            backgroundColor: toneStyles.cardBackground,
            borderColor: pressed ? theme.colors.accentBrand : toneStyles.borderColor,
          }}
        >
          <View style={{ gap: compact ? theme.spacing.xs : theme.spacing.sm }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: theme.spacing.xs,
              }}
            >
              <View
                style={{
                  width: compact ? 30 : 34,
                  height: compact ? 30 : 34,
                  borderRadius: theme.radii.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: toneStyles.badgeBackground,
                }}
              >
                <Text
                  style={{
                    color: toneStyles.badgeText,
                    fontSize: badgeLabel.length > 1 ? 10 : 12,
                    fontWeight: '900',
                  }}
                >
                  {badgeLabel}
                </Text>
              </View>

              <Text
                style={{
                  color: theme.colors.inkMuted,
                  fontSize: 10,
                  fontWeight: '800',
                  letterSpacing: 0.4,
                  textTransform: 'uppercase',
                }}
              >
                {eyebrow}
              </Text>
            </View>

            <View style={{ gap: 4 }}>
              <Text style={{ color: theme.colors.ink, fontSize: compact ? 14 : 15, fontWeight: '800' }}>
                {title}
              </Text>
              <Text
                style={{
                  color: theme.colors.inkSoft,
                  fontSize: 12,
                  lineHeight: compact ? 18 : 19,
                }}
              >
                {description}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTopWidth: 1,
              borderTopColor: theme.colors.stroke,
              paddingTop: theme.spacing.sm,
            }}
          >
            <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '800' }}>
              {actionLabel}
            </Text>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 14, fontWeight: '800' }}>
              {'>'}
            </Text>
          </View>
        </SurfaceCard>
      )}
    </Pressable>
  )
}

const InfoCard = ({
  title,
  eyebrow,
  subtitle,
  children,
  backgroundColor,
  borderColor,
}: {
  title: string
  eyebrow?: string
  subtitle?: string
  children: ReactNode
  backgroundColor?: string
  borderColor?: string
}) => (
  <SurfaceCard
    style={{
      gap: theme.spacing.xs,
      backgroundColor: backgroundColor ?? theme.colors.surface,
      borderColor: borderColor ?? theme.colors.stroke,
    }}
  >
    <SectionHeading eyebrow={eyebrow} title={title} subtitle={subtitle} />
    {children}
  </SurfaceCard>
)

const StorePricePanel = ({
  prices,
}: {
  prices: ScoredPhone['prices']
}) => {
  if (prices.length === 0) return null

  return (
    <SurfaceCard style={{ gap: theme.spacing.xs, backgroundColor: theme.colors.surfaceHigh }}>
      <SectionHeading
        eyebrow="Tracked prices"
        title="Current store pricing"
        subtitle="Current tracked listings from Decide's monitored retailers."
      />
      {prices.slice(0, 3).map((price) => (
        <View
          key={`${price.store}-${price.scraped_at}`}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: theme.spacing.sm,
          }}
        >
          <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
            {STORE_LABELS[price.store] ?? price.store}
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 12, fontWeight: '700' }}>
            {formatFullNaira(price.price_ngn)}
          </Text>
        </View>
      ))}
    </SurfaceCard>
  )
}

const RecommendationCard = ({
  phone,
  rank,
  result,
}: {
  phone: ScoredPhone
  rank: number
  result: RecommendationResult
}) => {
  const addPhone = useCompareStore((state) => state.addPhone)
  const removePhone = useCompareStore((state) => state.removePhone)
  const isInTray = useCompareStore((state) => state.isInTray(phone.slug))
  const isTrayFull = useCompareStore((state) => state.isTrayFull())
  const budgetStatus = useMemo(() => getBudgetStatus(result, phone), [result, phone])
  const displayPrice = getPrimaryDisplayPrice(phone)
  const matchTone = getMatchTone(phone.match_percentage)

  return (
    <SurfaceCard padded={false} style={{ overflow: 'hidden' }}>
      {rank === 1 ? (
        <View
          style={{
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.xs,
            backgroundColor: theme.colors.accentSubtle,
            borderBottomWidth: 1,
            borderBottomColor: '#B2F5EA',
          }}
        >
          <Text
            style={{
              color: theme.colors.accentBrand,
              fontSize: 12,
              fontWeight: '800',
              textTransform: 'uppercase',
            }}
          >
            {budgetStatus.isFallback ? 'Closest viable pick' : 'Best match'}
          </Text>
        </View>
      ) : null}

      <View style={{ padding: theme.spacing.md, gap: theme.spacing.md }}>
        {budgetStatus.isFallback && budgetStatus.isAboveBudget ? (
          <SurfaceCard
            style={{
              gap: theme.spacing.xs,
              backgroundColor: theme.colors.warningSubtle,
              borderColor: '#FCD34D',
            }}
          >
            <SectionEyebrow>Above-budget fallback</SectionEyebrow>
            <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '700' }}>
              No strong clean fit was found within your stated budget.
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              This is the closest viable option we could stand behind for your current filters.
              {budgetStatus.overBudgetAmount != null
                ? ` It sits about ${formatFullNaira(budgetStatus.overBudgetAmount)} above your budget.`
                : ''}
            </Text>
          </SurfaceCard>
        ) : null}

        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <PhoneThumbnail
            imageUrl={phone.image_url}
            name={phone.name}
            size={68}
            featured={rank === 1}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>
              {phone.brand_name}
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '800' }}>
              {phone.name}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
              {phone.tags.slice(0, 3).map((tag) => (
                <InlinePill key={tag} label={tag} />
              ))}
            </View>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text
              style={{
                color: getMatchColor(phone.match_percentage),
                fontSize: 24,
                fontWeight: '900',
              }}
            >
              {Math.round(phone.match_percentage)}%
            </Text>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 11 }}>{matchTone}</Text>
          </View>
        </View>

        {displayPrice != null ? (
          <SurfaceCard style={{ gap: 2, backgroundColor: theme.colors.surfaceHigh }}>
            <SectionEyebrow>Recommendation price</SectionEyebrow>
            <Text style={{ color: theme.colors.ink, fontSize: 19, fontWeight: '800' }}>
              {formatFullNaira(displayPrice)}
            </Text>
            {budgetStatus.isAboveBudget && budgetStatus.overBudgetAmount != null ? (
              <Text style={{ color: theme.colors.warning, fontSize: 12, fontWeight: '700' }}>
                About {formatFullNaira(budgetStatus.overBudgetAmount)} above your budget
              </Text>
            ) : (
              <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
                Used as the main budget reference for this recommendation
              </Text>
            )}
          </SurfaceCard>
        ) : null}

        <ScoreBarGroup
          scores={{
            battery: phone.score_battery,
            camera: phone.score_camera,
            performance: phone.score_performance,
            build: phone.score_build,
          }}
        />

        {phone.gray_market_risk !== 'low' ? (
          <SurfaceCard
            style={{
              gap: theme.spacing.xs,
              backgroundColor: theme.colors.warningSubtle,
              borderColor: '#FCD34D',
            }}
          >
            <SectionEyebrow>
              {phone.gray_market_risk === 'high' ? 'High gray market risk' : 'Verify before buying'}
            </SectionEyebrow>
            {phone.gray_market_note ? (
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                {phone.gray_market_note}
              </Text>
            ) : null}
          </SurfaceCard>
        ) : null}

        {phone.local_support_note ? (
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            <Text style={{ color: theme.colors.ink, fontWeight: '700' }}>Local support: </Text>
            {phone.local_support_note}
          </Text>
        ) : null}

        <DetailList title="Why it works for you" items={phone.reasons} />
        <DetailList title="Before you buy" items={phone.tradeoffs} />
        <StorePricePanel prices={phone.prices} />

        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <View style={{ flex: 1 }}>
            <AppButton
              fullWidth
              onPress={() =>
                router.push({
                  pathname: '/phones/[slug]',
                  params: { slug: phone.slug },
                })
              }
            >
              View full specs
            </AppButton>
          </View>
          <View style={{ flex: 1 }}>
            <AppButton
              fullWidth
              variant={isInTray ? 'secondary' : 'ghost'}
              disabled={!isInTray && isTrayFull}
              onPress={() =>
                isInTray
                  ? removePhone(phone.slug)
                  : addPhone({
                      id: phone.phone_id,
                      slug: phone.slug,
                      name: phone.name,
                      image_url: phone.image_url,
                      brand_name: phone.brand_name,
                      os_type: phone.os_type,
                    })
              }
            >
              {isInTray ? 'In comparison' : 'Compare'}
            </AppButton>
          </View>
        </View>
      </View>
    </SurfaceCard>
  )
}

const OtherPhoneRow = ({ phone }: { phone: ScoredPhone }) => (
  <Link href={{ pathname: '/phones/[slug]', params: { slug: phone.slug } }} asChild>
    <Pressable>
      {({ pressed }) => (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
            opacity: pressed ? 0.95 : 1,
          }}
        >
          <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={44} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
              {phone.name}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
              {formatCompactNaira(phone.lowest_price_ngn)}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text
              style={{
                color: getMatchColor(phone.match_percentage),
                fontSize: 14,
                fontWeight: '800',
              }}
            >
              {Math.round(phone.match_percentage)}%
            </Text>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 11 }}>
              {getMatchTone(phone.match_percentage)}
            </Text>
          </View>
        </View>
      )}
    </Pressable>
  </Link>
)

const OtherPhonesCard = ({ phones }: { phones: ScoredPhone[] }) => {
  const [open, setOpen] = useState(false)

  if (phones.length === 0) return null

  return (
    <SurfaceCard padded={false} style={{ overflow: 'hidden' }}>
      <Pressable onPress={() => setOpen((value) => !value)}>
        {({ pressed }) => (
          <View
            style={{
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: pressed ? theme.colors.surface : theme.colors.surfaceHigh,
            }}
          >
            <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
              {phones.length} other phone{phones.length === 1 ? '' : 's'} at your budget
            </Text>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>
              {open ? 'Hide' : 'Show'}
            </Text>
          </View>
        )}
      </Pressable>

      {open ? (
        <View>
          {phones.map((phone, index) => (
            <View key={phone.slug}>
              {index > 0 ? (
                <View style={{ height: 1, backgroundColor: theme.colors.stroke }} />
              ) : null}
              <OtherPhoneRow phone={phone} />
            </View>
          ))}
        </View>
      ) : null}
    </SurfaceCard>
  )
}

const getComparePhoneFromAgentItem = (phone: AgentPresentationPhoneItem) => ({
  id: Math.abs(
    phone.slug.split('').reduce((total, char) => total + char.charCodeAt(0), 0)
  ),
  slug: phone.slug,
  name: phone.name,
  image_url: phone.image_url,
  brand_name: phone.tag ?? 'Recommendation',
  os_type: 'android' as const,
})

const AgentActionList = ({ actions }: { actions: AgentPresentationAction[] }) => {
  if (actions.length === 0) return null

  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <SectionHeading
        eyebrow="Next actions"
        title="Suggested next actions"
        subtitle="These are the most useful follow-up moves from this answer."
      />
      {actions.map((action, index) => (
        <View
          key={`${action.type}-${action.label}`}
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: theme.spacing.sm,
            paddingVertical: index === 0 ? 0 : theme.spacing.xs,
            borderTopWidth: index === 0 ? 0 : 1,
            borderTopColor: theme.colors.stroke,
          }}
        >
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: theme.radii.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.colors.accentSubtle,
              borderWidth: 1,
              borderColor: '#99F6E4',
              marginTop: 1,
            }}
          >
            <Text style={{ color: theme.colors.accentBrand, fontSize: 11, fontWeight: '800' }}>
              {index + 1}
            </Text>
          </View>
          <Text style={{ flex: 1, color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            {action.label}
          </Text>
        </View>
      ))}
    </SurfaceCard>
  )
}

const AgentPhoneCard = ({
  title,
  phone,
}: {
  title: string
  phone: AgentPresentationPhoneItem
}) => {
  const addPhone = useCompareStore((state) => state.addPhone)
  const removePhone = useCompareStore((state) => state.removePhone)
  const isInTray = useCompareStore((state) => state.isInTray(phone.slug))
  const isTrayFull = useCompareStore((state) => state.isTrayFull())

  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <SectionHeading
        eyebrow={title}
        title={phone.name}
        subtitle="This is the main phone the agent is putting forward from your prompt."
      />
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={60} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>
            Tracked price
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '800' }}>
            {formatCompactNaira(phone.price_ngn)}
          </Text>
          {phone.reason ? (
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              {phone.reason}
            </Text>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {phone.tag ? <InlinePill label={phone.tag} tone="accent" /> : null}
          {typeof phone.match_percentage === 'number' ? (
            <>
              <Text
                style={{
                  color: getMatchColor(phone.match_percentage),
                  fontSize: 13,
                  fontWeight: '800',
                }}
              >
                {Math.round(phone.match_percentage)}%
              </Text>
              <Text style={{ color: theme.colors.inkMuted, fontSize: 11 }}>
                {getMatchTone(phone.match_percentage)}
              </Text>
            </>
          ) : null}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <AppButton
            fullWidth
            onPress={() =>
              router.push({
                pathname: '/phones/[slug]',
                params: { slug: phone.slug },
              })
            }
          >
            View full specs
          </AppButton>
        </View>
        <View style={{ flex: 1 }}>
          <AppButton
            fullWidth
            variant={isInTray ? 'secondary' : 'ghost'}
            disabled={!isInTray && isTrayFull}
            onPress={() =>
              isInTray
                ? removePhone(phone.slug)
                : addPhone(getComparePhoneFromAgentItem(phone))
            }
          >
            {isInTray ? 'In comparison' : 'Compare'}
          </AppButton>
        </View>
      </View>
    </SurfaceCard>
  )
}

const AgentComparisonCard = ({
  rows,
}: {
  rows: NonNullable<AgentPresentation['comparison_rows']>
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <SectionHeading
      eyebrow="Comparison details"
      title="Where each phone leads"
      subtitle="This keeps the comparison grounded in the specific metrics Decide checked."
    />
    {rows.map((row) => (
      <View
        key={row.label}
        style={{
          gap: 4,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.sm,
          borderRadius: theme.radii.lg,
          borderWidth: 1,
          borderColor: row.is_priority_row ? '#99F6E4' : theme.colors.stroke,
          backgroundColor: row.is_priority_row
            ? theme.colors.accentSubtle
            : theme.colors.surfaceHigh,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: theme.spacing.sm,
          }}
        >
          <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
            {row.label}
          </Text>
          {row.winner ? (
            <InlinePill
              label={row.winner === 'a' ? 'Phone A' : row.winner === 'b' ? 'Phone B' : 'Tie'}
              tone={row.winner === 'tie' ? 'muted' : 'accent'}
            />
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <View
            style={{
              flex: 1,
              gap: 4,
              padding: theme.spacing.sm,
              borderRadius: theme.radii.lg,
              borderWidth: 1,
              borderColor: theme.colors.stroke,
              backgroundColor: theme.colors.surface,
            }}
          >
            <Text
              style={{
                color: theme.colors.inkMuted,
                fontSize: 11,
                fontWeight: '800',
                textTransform: 'uppercase',
              }}
            >
              Phone A
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
              {String(row.phone_a_value ?? '-')}
            </Text>
          </View>
          <View
            style={{
              flex: 1,
              gap: 4,
              padding: theme.spacing.sm,
              borderRadius: theme.radii.lg,
              borderWidth: 1,
              borderColor: theme.colors.stroke,
              backgroundColor: theme.colors.surface,
            }}
          >
            <Text
              style={{
                color: theme.colors.inkMuted,
                fontSize: 11,
                fontWeight: '800',
                textTransform: 'uppercase',
              }}
            >
              Phone B
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
              {String(row.phone_b_value ?? '-')}
            </Text>
          </View>
        </View>
      </View>
    ))}
  </SurfaceCard>
)

const verdictToneToPill = (
  tone: NonNullable<AgentPresentation['verdict']>['tone']
): 'accent' | 'muted' => (tone === 'positive' ? 'accent' : 'muted')

export const AdvisorParityContent = () => {
  const params = useLocalSearchParams<{ mode?: string; prompt?: string }>()
  const requestedMode = Array.isArray(params.mode) ? params.mode[0] : params.mode
  const requestedPrompt = Array.isArray(params.prompt) ? params.prompt[0] : params.prompt
  const [mode, setMode] = useState<AssistantMode>('guided')
  const [message, setMessage] = useState('')
  const agentMutation = useMutation({ mutationFn: decide })
  const assistant = useAssistant()
  const user = useAuthStore((state) => state.user)

  useEffect(() => {
    if (requestedMode === 'agent') {
      setMode('agent')
    }
  }, [requestedMode])

  useEffect(() => {
    if (!requestedPrompt) return

    setMode('agent')
    setMessage(requestedPrompt)
  }, [requestedPrompt])

  const isGuided = mode === 'guided'
  const isFirstStep = assistant.currentStep === 'os'
  const isResults = assistant.currentStep === 'results'
  const stepNumber = !isResults ? assistant.getStepNumber(assistant.currentStep) : null
  const totalSteps = assistant.getTotalSteps()
  const pageTitle = isGuided ? 'Guided Assistant' : 'AI Agent'

  const agentPresentation =
    agentMutation.data && agentMutation.data.mode !== 'ambiguous'
      ? (agentMutation.data as AgentSuccessResponse).presentation
      : null

  const ambiguousResponse =
    agentMutation.data && agentMutation.data.mode === 'ambiguous'
      ? (agentMutation.data as AgentAmbiguousResponse)
      : null

  const resultsHeading = assistant.result ? getResultsHeading(assistant.result) : null
  const topRecommendations = assistant.result?.recommendations.slice(0, 3) ?? []
  const otherRecommendations = assistant.result?.recommendations.slice(3) ?? []
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const isCompact = width < 768
  const shortcutGridGap = theme.spacing.sm
  const contentWidth = Math.min(width, 720) - theme.spacing.lg * 2
  const shortcutSectionInnerWidth = contentWidth - theme.spacing.md * 2
  const estimatedShortcutColumnWidth = Math.floor(
    (shortcutSectionInnerWidth - shortcutGridGap) / 2
  )
  const allowTwoColumnShortcuts = estimatedShortcutColumnWidth >= 132
  const homeShortcuts = [
    {
      key: 'brands',
      eyebrow: 'Brands',
      badgeLabel: 'B',
      title: 'Browse brands',
      description: 'Start with a maker first.',
      actionLabel: 'Explore',
      tone: 'brands' as const,
      onPress: () => router.push('/brands'),
    },
    {
      key: 'saved',
      eyebrow: 'Saved',
      badgeLabel: 'S',
      title: 'Saved phones',
      description: user
        ? 'Return to your shortlist.'
        : 'Sign in to keep a shortlist.',
      actionLabel: user ? 'Open' : 'Sign in',
      tone: 'saved' as const,
      onPress: () =>
        user
          ? router.push('/saved')
          : router.push('/login?redirectTo=%2Fsaved'),
    },
    {
      key: 'alerts',
      eyebrow: 'Alerts',
      badgeLabel: 'A',
      title: 'Price alerts',
      description: user
        ? 'Manage tracked price drops.'
        : 'Sign in to track price drops.',
      actionLabel: user ? 'Manage' : 'Sign in',
      tone: 'alerts' as const,
      onPress: () =>
        user
          ? router.push('/alerts')
          : router.push('/login?redirectTo=%2Falerts'),
    },
    {
      key: 'account',
      eyebrow: user ? 'Account' : 'Access',
      badgeLabel: user ? 'ME' : 'IN',
      title: user ? 'My account' : 'Sign in',
      description: user
        ? 'Profile, security, and sessions.'
        : 'Open your Decide account.',
      actionLabel: user ? 'Open' : 'Continue',
      tone: 'account' as const,
      onPress: () =>
        user
          ? router.push('/account')
          : router.push('/login?redirectTo=%2Faccount'),
    },
  ]
  const shortcutRows = allowTwoColumnShortcuts
    ? homeShortcuts.reduce<typeof homeShortcuts[number][][]>((rows, shortcut, index) => {
        if (index % 2 === 0) {
          rows.push([shortcut])
        } else {
          rows[rows.length - 1]?.push(shortcut)
        }

        return rows
      }, [])
    : homeShortcuts.map((shortcut) => [shortcut])

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: theme.colors.canvas }}>
      <View
        style={{
          borderBottomWidth: 1,
          borderBottomColor: theme.colors.stroke,
          backgroundColor: theme.colors.canvas,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: isCompact ? undefined : 720,
            alignSelf: isCompact ? 'stretch' : 'center',
            gap: theme.spacing.sm,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: theme.spacing.sm,
            }}
          >
            <AppWordmark />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
              {isGuided && !isResults && stepNumber != null ? (
                <StepDots current={stepNumber} total={totalSteps} />
              ) : (
                <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>{pageTitle}</Text>
              )}
              <ShellAccountMenu />
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: theme.spacing.sm,
            }}
          >
            <ModeToggle mode={mode} onChange={setMode} />
            {isGuided && !isFirstStep ? (
              <Pressable onPress={assistant.reset}>
                <Text style={{ color: theme.colors.inkSoft, fontSize: 12, fontWeight: '600' }}>
                  Start over
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: theme.spacing.xxl * 3 + insets.bottom,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 720,
            alignSelf: 'center',
            paddingHorizontal: theme.spacing.lg,
            paddingTop: theme.spacing.lg,
            gap: theme.spacing.lg,
          }}
        >
          {!isGuided ? (
            <View style={{ gap: theme.spacing.lg }}>
              <View style={{ alignItems: 'center', gap: theme.spacing.xs }}>
                <SectionEyebrow>AI assistant</SectionEyebrow>
                <Text style={{ color: theme.colors.ink, fontSize: 30, fontWeight: '900' }}>
                  Ask naturally
                </Text>
                <Text
                  style={{
                    color: theme.colors.inkSoft,
                    fontSize: 14,
                    lineHeight: 22,
                    textAlign: 'center',
                  }}
                >
                  Try things like "best Samsung phone under 500k", "analyze Redmi Note 13",
                  or "compare Samsung A34 vs Redmi Note 13".
                </Text>
              </View>

              <SurfaceCard style={{ gap: theme.spacing.md }}>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  placeholder="Ask Decide anything about phones..."
                  placeholderTextColor={theme.colors.inkMuted}
                  style={{
                    minHeight: 120,
                    textAlignVertical: 'top',
                    borderRadius: theme.radii.lg,
                    borderWidth: 1,
                    borderColor: theme.colors.stroke,
                    backgroundColor: theme.colors.canvas,
                    paddingHorizontal: theme.spacing.md,
                    paddingVertical: theme.spacing.sm,
                    color: theme.colors.ink,
                    fontSize: 15,
                    lineHeight: 22,
                  }}
                />
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: theme.spacing.sm,
                  }}
                >
                  <AppButton
                    variant="ghost"
                    onPress={() => {
                      setMessage('')
                      agentMutation.reset()
                    }}
                  >
                    Clear
                  </AppButton>
                  <AppButton
                    loading={agentMutation.isPending}
                    disabled={message.trim().length === 0}
                    onPress={() => agentMutation.mutate({ message })}
                  >
                    Ask assistant
                  </AppButton>
                </View>
              </SurfaceCard>

              {agentMutation.isPending ? (
                <LoadingState
                  title="Thinking through your brief..."
                  message="The Decide agent is parsing intent, checking matching phones, and composing the best response path."
                />
              ) : null}

              {agentMutation.isError ? (
                <ErrorState
                  title="The AI agent could not complete that request"
                  message={(agentMutation.error as Error).message}
                  actions={[
                    {
                      label: 'Try again',
                      onPress: () => {
                        if (!message.trim()) return
                        agentMutation.mutate({ message })
                      },
                    },
                  ]}
                />
              ) : null}

              {ambiguousResponse ? (
                <InfoCard
                  eyebrow="Ambiguous match"
                  title="Multiple close matches found"
                  subtitle="The parser found more than one plausible device. Choose the exact one you meant."
                >
                  <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
                    I found multiple possible matches for "{ambiguousResponse.query}". Choose one to continue.
                  </Text>
                  <View style={{ gap: theme.spacing.sm, marginTop: theme.spacing.sm }}>
                    {ambiguousResponse.candidates.map((candidate) => (
                      <SelectorCard
                        key={candidate.slug}
                        label={candidate.name}
                        description={candidate.brand_name}
                        onPress={() => {
                          setMessage(candidate.name)
                          agentMutation.mutate({ message: candidate.name })
                        }}
                      />
                    ))}
                  </View>
                </InfoCard>
              ) : null}

              {agentPresentation ? (
                <View style={{ gap: theme.spacing.md }}>
                  <SurfaceCard style={{ gap: theme.spacing.sm }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: theme.spacing.sm,
                      }}
                    >
                      <View style={{ flex: 1, gap: theme.spacing.xs }}>
                        <Text
                          style={{
                            color: theme.colors.inkMuted,
                            fontSize: 12,
                            fontWeight: '700',
                            textTransform: 'uppercase',
                          }}
                        >
                          {agentPresentation.mode}
                        </Text>
                        <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '800' }}>
                          {agentPresentation.title}
                        </Text>
                        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
                          {agentPresentation.summary}
                        </Text>
                      </View>
                      {agentPresentation.verdict ? (
                        <InlinePill
                          label={agentPresentation.verdict.headline}
                          tone={verdictToneToPill(agentPresentation.verdict.tone)}
                        />
                      ) : null}
                    </View>
                    {agentPresentation.breakdown ? (
                      <View
                        style={{
                          paddingTop: theme.spacing.sm,
                          borderTopWidth: 1,
                          borderTopColor: theme.colors.stroke,
                        }}
                      >
                        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
                          {agentPresentation.breakdown}
                        </Text>
                      </View>
                    ) : null}
                    {agentPresentation.verdict?.subheadline ? (
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                        {agentPresentation.verdict.subheadline}
                      </Text>
                    ) : null}
                  </SurfaceCard>

                  {agentPresentation.primary_phone ? (
                    <AgentPhoneCard title="Primary result" phone={agentPresentation.primary_phone} />
                  ) : null}

                  {agentPresentation.budget ? (
                    <InfoCard
                      eyebrow="Budget check"
                      title="How it sits against your spend"
                      subtitle="This reflects the current tracked pricing attached to the recommended phone."
                    >
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                        {agentPresentation.budget.message}
                      </Text>
                    </InfoCard>
                  ) : null}

                  {agentPresentation.reasons.length > 0 ? (
                    <InfoCard
                      eyebrow="Strengths"
                      title="Why it works for this brief"
                      subtitle="These are the strongest reasons the agent pushed this answer to the top."
                    >
                      <View style={{ gap: theme.spacing.xs }}>
                        {agentPresentation.reasons.map((reason) => (
                          <Text key={reason} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                            - {reason}
                          </Text>
                        ))}
                      </View>
                    </InfoCard>
                  ) : null}

                  {agentPresentation.tradeoffs.length > 0 ? (
                    <InfoCard
                      eyebrow="Tradeoffs"
                      title="What to watch before you buy"
                      subtitle="These are the downsides or checks that still matter even for the best-looking answer."
                    >
                      <View style={{ gap: theme.spacing.xs }}>
                        {agentPresentation.tradeoffs.map((tradeoff) => (
                          <Text key={tradeoff} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                            - {tradeoff}
                          </Text>
                        ))}
                      </View>
                    </InfoCard>
                  ) : null}

                  {agentPresentation.alternatives.length > 0 ? (
                    <SurfaceCard style={{ gap: theme.spacing.sm }}>
                      <SectionHeading
                        eyebrow="Alternatives"
                        title="Other strong directions to consider"
                        subtitle="These are not random backups. They are the nearest credible alternatives from the same answer."
                      />
                      {agentPresentation.alternatives.map((phone, index) => (
                        <Link
                          key={phone.slug}
                          href={{ pathname: '/phones/[slug]', params: { slug: phone.slug } }}
                          asChild
                        >
                          <Pressable>
                            {({ pressed }) => (
                              <View
                                style={{
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  gap: theme.spacing.sm,
                                  paddingTop: index === 0 ? 0 : theme.spacing.sm,
                                  borderTopWidth: index === 0 ? 0 : 1,
                                  borderTopColor: theme.colors.stroke,
                                  opacity: pressed ? 0.95 : 1,
                                }}
                              >
                                <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={48} />
                                <View style={{ flex: 1, gap: 2 }}>
                                  <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>
                                    {phone.tag ?? 'Alternative option'}
                                  </Text>
                                  <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
                                    {phone.name}
                                  </Text>
                                  <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
                                    {formatCompactNaira(phone.price_ngn)}
                                  </Text>
                                  {phone.reason ? (
                                    <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                                      {phone.reason}
                                    </Text>
                                  ) : null}
                                </View>
                                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                                  {phone.tag ? <InlinePill label={phone.tag} tone="muted" /> : null}
                                  {typeof phone.match_percentage === 'number' ? (
                                    <Text
                                      style={{
                                        color: getMatchColor(phone.match_percentage),
                                        fontSize: 13,
                                        fontWeight: '800',
                                      }}
                                    >
                                      {Math.round(phone.match_percentage)}%
                                    </Text>
                                  ) : null}
                                </View>
                              </View>
                            )}
                          </Pressable>
                        </Link>
                      ))}
                    </SurfaceCard>
                  ) : null}

                  {agentPresentation.comparison_rows && agentPresentation.comparison_rows.length > 0 ? (
                    <AgentComparisonCard rows={agentPresentation.comparison_rows} />
                  ) : null}

                  <AgentActionList actions={agentPresentation.actions} />
                </View>
              ) : null}
            </View>
          ) : (
            <>
              {assistant.currentStep === 'os' ? (
                <View style={{ gap: theme.spacing.md }}>
                  <View style={{ gap: theme.spacing.xs }}>
                    <SectionEyebrow>Step 1</SectionEyebrow>
                    <Text style={{ color: theme.colors.ink, fontSize: 30, fontWeight: '900' }}>
                      Android or iPhone?
                    </Text>
                    <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
                      This choice shapes your budget range, available brands, and how many steps
                      Decide will use to reach the strongest match.
                    </Text>
                  </View>

                  <GuidedOsCard
                    eyebrow="Android"
                    label="Android"
                    description="More choice, broader catalog coverage, and the strongest value range for most Nigerian budgets."
                    traits={[
                      'Samsung, Tecno, Infinix, Xiaomi, Google, and more.',
                      'Works best when you want flexibility across lower and mid budgets.',
                      'Keeps the full brand-selection step in the guided path.',
                    ]}
                    pathHint="5 steps"
                    onPress={() => assistant.selectOs('android')}
                  />

                  <GuidedOsCard
                    eyebrow="iOS"
                    label="iPhone"
                    description="A more premium, simpler path when you already know you want Apple."
                    traits={[
                      'Apple-only path with a tighter price range and simpler decision tree.',
                      'Skips brand selection and goes straight into the iPhone flow.',
                      'Better fit if resale value, polish, and long-term consistency matter most.',
                    ]}
                    pathHint="4 steps"
                    onPress={() => assistant.selectOs('ios')}
                  />

                  <SurfaceCard
                    style={{
                      gap: theme.spacing.xs,
                      backgroundColor: theme.colors.surfaceHigh,
                    }}
                  >
                    <Text
                      style={{
                        color: theme.colors.ink,
                        fontSize: 13,
                        fontWeight: '700',
                      }}
                    >
                      Not sure where to start?
                    </Text>
                    <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                      Most buyers under {formatFullNaira(200000)} should usually start with Android
                      because it keeps more realistic options in range.
                    </Text>
                  </SurfaceCard>

                  <SurfaceCard style={{ gap: theme.spacing.md }}>
                    <SectionHeading
                      eyebrow="Quick access"
                      title="More ways to use Decide"
                      subtitle="Open brands, saved phones, alerts, and account tools right from the home hub."
                    />

                    <View style={{ gap: shortcutGridGap }}>
                      {shortcutRows.map((shortcutRow) => (
                        <View
                          key={shortcutRow.map((shortcut) => shortcut.key).join('-')}
                          style={{
                            flexDirection: allowTwoColumnShortcuts ? 'row' : 'column',
                            alignItems: 'stretch',
                            gap: shortcutGridGap,
                          }}
                        >
                          {shortcutRow.map((shortcut) => (
                            <HomeShortcutCard
                              key={shortcut.key}
                              compact={allowTwoColumnShortcuts}
                              eyebrow={shortcut.eyebrow}
                              badgeLabel={shortcut.badgeLabel}
                              title={shortcut.title}
                              description={shortcut.description}
                              actionLabel={shortcut.actionLabel}
                              tone={shortcut.tone}
                              onPress={shortcut.onPress}
                            />
                          ))}
                          {allowTwoColumnShortcuts && shortcutRow.length === 1 ? (
                            <View style={{ flex: 1 }} />
                          ) : null}
                        </View>
                      ))}
                    </View>
                  </SurfaceCard>
                </View>
              ) : null}

              {assistant.currentStep === 'brand' ? (
                <View style={{ gap: theme.spacing.sm }}>
                  {ANDROID_BRANDS.map((brand) => (
                    <SelectorCard
                      key={brand.slug}
                      icon={brand.label.slice(0, 1)}
                      label={brand.label}
                      description={`Focus on ${brand.label} phones in the current Nigeria catalog.`}
                      onPress={() => assistant.selectBrand(brand.slug)}
                    />
                  ))}
                  <SelectorCard
                    icon="Any"
                    label="No preference"
                    description="Let Decide search across brands for the strongest overall fit."
                    onPress={() => assistant.selectBrand('any')}
                  />
                </View>
              ) : null}

              {assistant.currentStep === 'budget' ? (
                <View style={{ gap: theme.spacing.sm }}>
                  {BUDGET_TIERS.map((tier) => (
                    <SelectorCard
                      key={tier.label}
                      icon={tier.range}
                      label={tier.label}
                      description={`${tier.range} - ${tier.description}`}
                      onPress={() => assistant.selectBudget(tier.max)}
                    />
                  ))}
                </View>
              ) : null}

              {assistant.currentStep === 'usage' ? (
                <View style={{ gap: theme.spacing.sm }}>
                  {USAGE_OPTIONS.map((usage) => (
                    <SelectorCard
                      key={usage.slug}
                      icon={usage.icon}
                      label={usage.label}
                      description={usage.description}
                      onPress={() => assistant.selectUsage(usage.slug)}
                    />
                  ))}
                </View>
              ) : null}

              {assistant.currentStep === 'priorities' ? (
                <View style={{ gap: theme.spacing.md }}>
                  {PRIORITY_OPTIONS.map((priority) => (
                    <SurfaceCard key={priority.key} style={{ gap: theme.spacing.sm }}>
                      <Text
                        style={{
                          color: theme.colors.accentBrand,
                          fontSize: 12,
                          fontWeight: '800',
                          textTransform: 'uppercase',
                        }}
                      >
                        {priority.icon}
                      </Text>
                      <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '700' }}>
                        {priority.label}
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                        {priority.description}
                      </Text>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: theme.spacing.sm,
                        }}
                      >
                        <AppButton
                          variant="ghost"
                          onPress={() =>
                            assistant.updatePriority(
                              priority.key,
                              Math.max(1, assistant.priorities[priority.key] - 1)
                            )
                          }
                        >
                          -
                        </AppButton>
                        <Text style={{ color: theme.colors.ink, fontSize: 24, fontWeight: '900' }}>
                          {assistant.priorities[priority.key]}
                        </Text>
                        <AppButton
                          variant="ghost"
                          onPress={() =>
                            assistant.updatePriority(
                              priority.key,
                              Math.min(10, assistant.priorities[priority.key] + 1)
                            )
                          }
                        >
                          +
                        </AppButton>
                      </View>
                    </SurfaceCard>
                  ))}

                  {assistant.error ? (
                    <Text style={{ color: theme.colors.error, fontSize: 13 }}>
                      {assistant.error}
                    </Text>
                  ) : null}

                  <AppButton
                    fullWidth
                    loading={assistant.loading}
                    onPress={() => void assistant.submitAssistant()}
                  >
                    Get results
                  </AppButton>
                </View>
              ) : null}

              {assistant.currentStep === 'results' ? (
                assistant.loading ? (
                  <LoadingState
                    title="Finding your perfect phone..."
                    message="Scoring phones across battery, camera, performance, build, and current market fit."
                  />
                ) : assistant.error ? (
                  <ErrorState
                    title="Guided Assistant hit a problem"
                    message={assistant.error}
                    actions={[
                      {
                        label: 'Start over',
                        onPress: assistant.reset,
                      },
                    ]}
                  />
                ) : assistant.result?.budget_gap ? (
                  <InfoCard title={`No ${assistant.result.budget_gap.brand_name} phones at this budget`}>
                    <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
                      The cheapest {assistant.result.budget_gap.brand_name} phone we found is{' '}
                      {assistant.result.budget_gap.cheapest_phone_name} at{' '}
                      {formatFullNaira(assistant.result.budget_gap.cheapest_price_ngn)}.
                    </Text>
                    <View style={{ marginTop: theme.spacing.sm }}>
                      <AppButton variant="secondary" onPress={assistant.reset}>
                        Start over
                      </AppButton>
                    </View>
                  </InfoCard>
                ) : assistant.result ? (
                  <View style={{ gap: theme.spacing.lg }}>
                    <View style={{ gap: theme.spacing.xs }}>
                      <Text
                        style={{
                          color: theme.colors.accentBrand,
                          fontSize: 12,
                          fontWeight: '800',
                          textTransform: 'uppercase',
                        }}
                      >
                        {resultsHeading?.eyebrow}
                      </Text>
                      <Text style={{ color: theme.colors.ink, fontSize: 30, fontWeight: '900' }}>
                        {resultsHeading?.title}
                      </Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
                        {resultsHeading?.subtitle}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
                      <InlinePill
                        label={assistant.result.preferences.os_type === 'ios' ? 'iPhone' : 'Android'}
                        tone="accent"
                      />
                      <InlinePill
                        label={`Up to ${formatFullNaira(assistant.result.preferences.budget_max)}`}
                        tone="muted"
                      />
                      <InlinePill label={assistant.result.preferences.usage_type} />
                    </View>

                    {topRecommendations.map((phone, index) => (
                      <RecommendationCard
                        key={phone.slug}
                        phone={phone}
                        rank={index + 1}
                        result={assistant.result!}
                      />
                    ))}

                    <OtherPhonesCard phones={otherRecommendations} />

                    <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                      <AppButton variant="ghost" onPress={assistant.reset}>
                        Start over
                      </AppButton>
                      <Link href="/phones" asChild>
                        <Pressable>
                          <AppButton variant="secondary">Browse all phones</AppButton>
                        </Pressable>
                      </Link>
                    </View>
                  </View>
                ) : (
                  <EmptyState
                    title="No results yet"
                    message="Finish the guided questions and Decide will rank the best-fitting phones for this brief."
                    actions={[
                      {
                        label: 'Start guided flow',
                        onPress: assistant.reset,
                      },
                    ]}
                  />
                )
              ) : null}

              {!isFirstStep && !isResults ? (
                <View
                  style={{
                    paddingTop: theme.spacing.lg,
                    borderTopWidth: 1,
                    borderTopColor: theme.colors.stroke,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: theme.spacing.sm,
                  }}
                >
                  <AppButton variant="ghost" onPress={assistant.goBack}>
                    Back
                  </AppButton>
                  {assistant.error ? (
                    <Text
                      style={{
                        color: theme.colors.error,
                        fontSize: 12,
                        flex: 1,
                        textAlign: 'right',
                      }}
                    >
                      {assistant.error}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}




