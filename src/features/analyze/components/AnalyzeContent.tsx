import { useEffect, useMemo, useState } from 'react'
import { Link } from 'expo-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Pressable, Text, TextInput, View } from 'react-native'

import { analyzePhone } from '@/api/analyze'
import { searchPhones } from '@/api/phones'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { ChoiceChip } from '@/components/ui/ChoiceChip'
import { SearchField } from '@/components/ui/SearchField'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { BUDGET_TIERS, USAGE_OPTIONS } from '@/constants/assistant'
import { theme } from '@/constants/theme'
import { AnalyzeResult, PhoneSummary, PhoneVerdict } from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'
import { getMatchColor } from '@/utils/matchTone'

const VERDICT_COLORS = {
  green: { background: '#ECFDF5', border: '#BBF7D0', text: '#15803D' },
  blue: { background: '#EFF6FF', border: '#BFDBFE', text: '#1D4ED8' },
  yellow: { background: '#FEFCE8', border: '#FDE68A', text: '#A16207' },
  orange: { background: '#FFF7ED', border: '#FDBA74', text: '#C2410C' },
  red: { background: '#FEF2F2', border: '#FECACA', text: '#B91C1C' },
} as const

const getPhoneLowestPrice = (phone: { lowest_price_ngn?: number | null; prices?: Array<{ price_ngn: number }> }) => {
  if (typeof phone.lowest_price_ngn === 'number') return phone.lowest_price_ngn
  if (!phone.prices || phone.prices.length === 0) return null
  return Math.min(...phone.prices.map((price) => price.price_ngn))
}

const SearchResultRow = ({
  phone,
  onSelect,
}: {
  phone: PhoneSummary
  onSelect: (phone: PhoneSummary) => void
}) => {
  const lowestPrice = getPhoneLowestPrice(phone)

  return (
    <Pressable onPress={() => onSelect(phone)}>
      {({ pressed }) => (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
            backgroundColor: pressed ? theme.colors.surfaceHigh : theme.colors.surface,
          }}
        >
          <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={48} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
              {phone.name}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>{phone.brand_name}</Text>
          </View>
          {lowestPrice != null ? (
            <Text style={{ color: theme.colors.inkSoft, fontSize: 12, fontWeight: '600' }}>
              {formatCompactNaira(lowestPrice)}
            </Text>
          ) : null}
        </View>
      )}
    </Pressable>
  )
}

const SelectedPhoneCard = ({
  phone,
  onClear,
}: {
  phone: PhoneSummary
  onClear: () => void
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>
      Selected
    </Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
      <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={56} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>{phone.name}</Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>{phone.brand_name}</Text>
      </View>
      <Pressable onPress={onClear}>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 12, fontWeight: '700' }}>
          Clear
        </Text>
      </Pressable>
    </View>
  </SurfaceCard>
)

const DealbreakerCard = ({
  message,
}: {
  message: string
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm, backgroundColor: theme.colors.errorSubtle, borderColor: '#FECACA' }}>
    <Text style={{ color: theme.colors.error, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>
      Not recommended
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
      {message}
    </Text>
  </SurfaceCard>
)

const VerdictCard = ({
  verdict,
  budget,
}: {
  verdict: PhoneVerdict
  budget: number
}) => {
  const colors = VERDICT_COLORS[verdict.verdict.colour]
  const statusText =
    verdict.budget_status === 'within_budget' && verdict.price_gap_ngn != null
      ? `Fits your budget with ${formatFullNaira(verdict.price_gap_ngn)} left over`
      : verdict.budget_status === 'above_budget' && verdict.price_gap_ngn != null
        ? `${formatFullNaira(verdict.price_gap_ngn)} above your ${formatFullNaira(budget)} budget`
        : null

  return (
    <SurfaceCard padded={false} style={{ overflow: 'hidden' }}>
      <View
        style={{
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.background,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.xs,
        }}
      >
        <Text>{verdict.verdict.emoji}</Text>
        <Text style={{ color: colors.text, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>
          {verdict.verdict.headline}
        </Text>
      </View>

      <View style={{ padding: theme.spacing.md, gap: theme.spacing.md }}>
        <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
          <PhoneThumbnail imageUrl={verdict.phone.image_url} name={verdict.phone.name} size={64} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>{verdict.phone.brand_name}</Text>
            <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '800' }}>{verdict.phone.name}</Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              {verdict.verdict.subheadline}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text style={{ color: getMatchColor(verdict.phone.match_percentage), fontSize: 26, fontWeight: '900' }}>
              {Math.round(verdict.phone.match_percentage)}%
            </Text>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 11 }}>match</Text>
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <View
            style={{
              height: 6,
              borderRadius: theme.radii.pill,
              backgroundColor: theme.colors.surfaceHigh,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${Math.max(0, Math.min(100, verdict.phone.match_percentage))}%`,
                height: '100%',
                backgroundColor: colors.text,
              }}
            />
          </View>
        </View>

        <View style={{ gap: 2 }}>
          <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
            {formatCompactNaira(verdict.phone.lowest_price_ngn)}
          </Text>
          {statusText ? (
            <Text style={{ color: verdict.budget_status === 'within_budget' ? theme.colors.success : theme.colors.warning, fontSize: 12, fontWeight: '700' }}>
              {statusText}
            </Text>
          ) : null}
        </View>

        {verdict.phone.reasons.length > 0 ? (
          <View style={{ gap: theme.spacing.xs }}>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>
              Why it works
            </Text>
            {verdict.phone.reasons.map((reason) => (
              <Text key={reason} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                • {reason}
              </Text>
            ))}
          </View>
        ) : null}

        {verdict.phone.tradeoffs.length > 0 ? (
          <View style={{ gap: theme.spacing.xs }}>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>
              Before you buy
            </Text>
            {verdict.phone.tradeoffs.map((tradeoff) => (
              <Text key={tradeoff} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                • {tradeoff}
              </Text>
            ))}
          </View>
        ) : null}

        <Link href={{ pathname: '/phones/[slug]', params: { slug: verdict.phone.slug } }} asChild>
          <Pressable>
            <AppButton variant="secondary" fullWidth>
              View full specs
            </AppButton>
          </Pressable>
        </Link>
      </View>
    </SurfaceCard>
  )
}

const AlternativesSection = ({
  alternatives,
}: {
  alternatives: AnalyzeResult['alternatives']
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <View style={{ gap: 4 }}>
      <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
        Better alternatives at your budget
      </Text>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        These scored stronger for the same use case and budget.
      </Text>
    </View>
    {alternatives.map((phone, index) => (
      <Link key={phone.slug} href={{ pathname: '/phones/[slug]', params: { slug: phone.slug } }} asChild>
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
                <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
                  {phone.name}
                </Text>
                <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
                  {formatCompactNaira(phone.lowest_price_ngn)}
                </Text>
              </View>
              <Text style={{ color: getMatchColor(phone.match_percentage), fontSize: 15, fontWeight: '800' }}>
                {Math.round(phone.match_percentage)}%
              </Text>
            </View>
          )}
        </Pressable>
      </Link>
    ))}
  </SurfaceCard>
)

export const AnalyzeContent = () => {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [selectedPhone, setSelectedPhone] = useState<PhoneSummary | null>(null)
  const [budget, setBudget] = useState<number | null>(null)
  const [usageType, setUsageType] = useState<typeof USAGE_OPTIONS[number]['slug'] | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 250)
    return () => clearTimeout(timer)
  }, [query])

  const searchQuery = useQuery({
    queryKey: ['analyze-phone-search', debouncedQuery],
    queryFn: () => searchPhones(debouncedQuery),
    enabled: debouncedQuery.length >= 2 && !selectedPhone,
  })

  const analyzeMutation = useMutation({
    mutationFn: analyzePhone,
  })

  const canSubmit = Boolean(selectedPhone && budget && usageType)
  const verdict = analyzeMutation.data?.verdict
  const alternatives = analyzeMutation.data?.alternatives ?? []

  return (
    <AppScreen
      eyebrow="Should I buy this phone?"
      title="Analyze"
      subtitle="Search for a phone, set your budget and use case, and see whether it is truly worth it."
    >
      <View style={{ gap: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
          Which phone are you considering?
        </Text>
        <SearchField
          value={query}
          onChangeText={(value) => {
            setQuery(value)
            if (!value.trim()) setSelectedPhone(null)
          }}
          placeholder="e.g. Samsung Galaxy A55, iPhone 15..."
        />
        {selectedPhone ? (
          <SelectedPhoneCard
            phone={selectedPhone}
            onClear={() => {
              setSelectedPhone(null)
              setQuery('')
            }}
          />
        ) : null}
        {!selectedPhone && searchQuery.data && searchQuery.data.length > 0 ? (
          <SurfaceCard style={{ padding: 0, overflow: 'hidden' }}>
            {searchQuery.data.slice(0, 6).map((phone, index) => (
              <View key={phone.slug}>
                {index > 0 ? <View style={{ height: 1, backgroundColor: theme.colors.stroke }} /> : null}
                <SearchResultRow
                  phone={phone}
                  onSelect={(item) => {
                    setSelectedPhone(item)
                    setQuery(item.name)
                  }}
                />
              </View>
            ))}
          </SurfaceCard>
        ) : null}
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
          Your budget
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          {BUDGET_TIERS.map((tier) => (
            <ChoiceChip
              key={tier.label}
              label={tier.label}
              active={budget === tier.max}
              onPress={() => setBudget(tier.max)}
            />
          ))}
        </View>
        <TextInput
          keyboardType="number-pad"
          placeholder="Or type a custom amount"
          placeholderTextColor={theme.colors.inkMuted}
          value={budget && !BUDGET_TIERS.some((tier) => tier.max === budget) ? String(budget) : ''}
          onChangeText={(value) => setBudget(value ? Number(value.replace(/[^\d]/g, '')) : null)}
          style={{
            minHeight: 48,
            borderRadius: theme.radii.lg,
            borderWidth: 1,
            borderColor: theme.colors.stroke,
            backgroundColor: theme.colors.surface,
            paddingHorizontal: theme.spacing.md,
            color: theme.colors.ink,
            fontSize: 14,
          }}
        />
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
          Main use case
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          {USAGE_OPTIONS.map((usage) => (
            <Pressable key={usage.slug} onPress={() => setUsageType(usage.slug)} style={{ width: '48%' }}>
              {({ pressed }) => (
                <SurfaceCard
                  style={{
                    gap: 4,
                    minHeight: 96,
                    opacity: pressed ? 0.96 : 1,
                    borderColor: usageType === usage.slug ? theme.colors.accentBrand : theme.colors.stroke,
                    backgroundColor: usageType === usage.slug ? theme.colors.accentSubtle : theme.colors.surface,
                  }}
                >
                  <Text style={{ color: usageType === usage.slug ? theme.colors.accentBrand : theme.colors.inkMuted, fontSize: 12, fontWeight: '800' }}>
                    {usage.icon}
                  </Text>
                  <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '800' }}>
                    {usage.label}
                  </Text>
                  <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                    {usage.description}
                  </Text>
                </SurfaceCard>
              )}
            </Pressable>
          ))}
        </View>
      </View>

      <AppButton
        fullWidth
        loading={analyzeMutation.isPending}
        disabled={!canSubmit}
        onPress={() => {
          if (!selectedPhone || !budget || !usageType) return
          analyzeMutation.mutate({
            phone_slug: selectedPhone.slug,
            budget,
            usage_type: usageType,
          })
        }}
      >
        Analyze this phone
      </AppButton>

      {analyzeMutation.isError ? (
        <SurfaceCard style={{ gap: theme.spacing.xs, borderColor: '#FECACA', backgroundColor: theme.colors.errorSubtle }}>
          <Text style={{ color: theme.colors.error, fontSize: 15, fontWeight: '800' }}>
            Something went wrong
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
            {(analyzeMutation.error as Error).message}
          </Text>
        </SurfaceCard>
      ) : null}

      {analyzeMutation.data?.dealbreaker ? (
        <DealbreakerCard message={analyzeMutation.data.dealbreaker.message} />
      ) : null}

      {verdict ? <VerdictCard verdict={verdict} budget={budget ?? 0} /> : null}

      {alternatives.length > 0 ? <AlternativesSection alternatives={alternatives} /> : null}
    </AppScreen>
  )
}
