import { useEffect, useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native'

import { analyzePhone } from '@/api/analyze'
import { getPhoneBySlug, searchPhones } from '@/api/phones'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { MustCheckPanel } from '@/components/phone/MustCheckPanel'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { ChoiceChip } from '@/components/ui/ChoiceChip'
import { InlinePill } from '@/components/ui/InlinePill'
import { SearchField } from '@/components/ui/SearchField'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import { AnalyzeResult, PhoneSummary, PhoneVerdict } from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'
import { getMatchColor } from '@/utils/matchTone'

const QUICK_BUDGETS = [
  { label: '\u20A680k', value: 80_000 },
  { label: '\u20A6150k', value: 150_000 },
  { label: '\u20A6250k', value: 250_000 },
  { label: '\u20A6400k', value: 400_000 },
  { label: '\u20A6600k', value: 600_000 },
  { label: '\u20A61M+', value: 1_000_000 },
]

const USAGE_OPTIONS = [
  { slug: 'social', label: 'Social Media', description: 'Instagram, TikTok, WhatsApp, X', icon: 'S' },
  { slug: 'gaming', label: 'Gaming', description: 'PUBG, Call of Duty, FC Mobile', icon: 'G' },
  { slug: 'photo', label: 'Photography', description: 'Camera quality comes first', icon: 'P' },
  { slug: 'work', label: 'Work', description: 'Office apps, email, video calls', icon: 'W' },
  { slug: 'student', label: 'Student', description: 'Everyday use on a budget', icon: 'T' },
  { slug: 'flex', label: 'Status', description: 'Looking good is non-negotiable', icon: 'F' },
] as const

const VERDICT_COLORS = {
  green: { background: '#ECFDF5', border: '#BBF7D0', text: '#15803D' },
  blue: { background: '#EFF6FF', border: '#BFDBFE', text: '#1D4ED8' },
  yellow: { background: '#FEFCE8', border: '#FDE68A', text: '#A16207' },
  orange: { background: '#FFF7ED', border: '#FDBA74', text: '#C2410C' },
  red: { background: '#FEF2F2', border: '#FECACA', text: '#B91C1C' },
} as const

const SectionLabel = ({ children }: { children: string }) => (
  <Text
    style={{
      color: theme.colors.ink,
      fontSize: 14,
      fontWeight: '700',
    }}
  >
    {children}
  </Text>
)

const SectionIntro = ({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
}) => (
  <View style={{ gap: 4 }}>
    {eyebrow ? (
      <Text
        style={{
          color: theme.colors.inkMuted,
          fontSize: 12,
          fontWeight: '800',
          letterSpacing: 0.4,
          textTransform: 'uppercase',
        }}
      >
        {eyebrow}
      </Text>
    ) : null}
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

const InsightItem = ({ text }: { text: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.xs }}>
    <View
      style={{
        width: 6,
        height: 6,
        borderRadius: theme.radii.pill,
        backgroundColor: theme.colors.accentBrand,
        marginTop: 7,
      }}
    />
    <Text style={{ flex: 1, color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
      {text}
    </Text>
  </View>
)

const AnalyzeStartCard = ({
  eyebrow,
  title,
  description,
  actionLabel,
  onPress,
}: {
  eyebrow: string
  title: string
  description: string
  actionLabel: string
  onPress: () => void
}) => (
  <Pressable onPress={onPress}>
    {({ pressed }) => (
      <SurfaceCard
        style={{
          flex: 1,
          minWidth: 220,
          gap: theme.spacing.xs,
          opacity: pressed ? 0.96 : 1,
          borderColor: pressed ? theme.colors.accentBrand : theme.colors.stroke,
          backgroundColor: pressed ? theme.colors.accentSubtle : theme.colors.surface,
        }}
      >
        <Text
          style={{
            color: theme.colors.accentBrand,
            fontSize: 11,
            fontWeight: '900',
            letterSpacing: 0.5,
            textTransform: 'uppercase',
          }}
        >
          {eyebrow}
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900' }}>
          {title}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          {description}
        </Text>
        <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '900' }}>
          {actionLabel}
        </Text>
      </SurfaceCard>
    )}
  </Pressable>
)

const DetailSection = ({
  title,
  items,
}: {
  title: string
  items: string[]
}) => {
  if (items.length === 0) return null

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text
        style={{
          color: theme.colors.inkMuted,
          fontSize: 12,
          fontWeight: '800',
          letterSpacing: 0.4,
          textTransform: 'uppercase',
        }}
      >
        {title}
      </Text>
      <View style={{ gap: theme.spacing.xs }}>
        {items.map((item) => (
          <InsightItem key={item} text={item} />
        ))}
      </View>
    </View>
  )
}

const SearchResultRow = ({
  phone,
  onSelect,
}: {
  phone: PhoneSummary
  onSelect: (phone: PhoneSummary) => void
}) => {
  const lowestPrice =
    phone.prices.length > 0 ? Math.min(...phone.prices.map((price) => price.price_ngn)) : null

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
          <Text style={{ color: theme.colors.inkSoft, fontSize: 12, fontWeight: '600' }}>
            {formatCompactNaira(lowestPrice)}
          </Text>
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
    <Text
      style={{
        color: theme.colors.accentBrand,
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.4,
        textTransform: 'uppercase',
      }}
    >
      Selected phone
    </Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
      <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={56} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
          {phone.name}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>{phone.brand_name}</Text>
      </View>
      <Pressable onPress={onClear}>
        <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>
          Clear
        </Text>
      </Pressable>
    </View>
  </SurfaceCard>
)

const DealbreakerCard = ({ message }: { message: string }) => (
  <SurfaceCard
    style={{
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.errorSubtle,
      borderColor: '#FECACA',
    }}
  >
    <Text
      style={{
        color: theme.colors.error,
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.4,
        textTransform: 'uppercase',
      }}
    >
      Not recommended
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800', lineHeight: 22 }}>
      {message}
    </Text>
    <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
      Decide is treating this as a real dealbreaker, so the better move is usually to inspect the stronger alternatives below.
    </Text>
  </SurfaceCard>
)

const VerdictCard = ({
  verdict,
  budget,
  onOpenPhone,
}: {
  verdict: PhoneVerdict
  budget: number
  onOpenPhone: (slug: string) => void
}) => {
  const colors = VERDICT_COLORS[verdict.verdict.colour]
  const budgetMessage =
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
        <Text style={{ fontSize: 14 }}>{verdict.verdict.emoji}</Text>
        <Text
          style={{
            color: colors.text,
            fontSize: 12,
            fontWeight: '800',
            letterSpacing: 0.4,
            textTransform: 'uppercase',
          }}
        >
          {verdict.verdict.headline}
        </Text>
      </View>

      <View style={{ padding: theme.spacing.md, gap: theme.spacing.md }}>
        <SectionIntro
          eyebrow="Verdict summary"
          title="What Decide thinks at this budget"
          subtitle="This combines current tracked pricing, your chosen use case, and the phone's Decide score profile."
        />
        <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
          <PhoneThumbnail imageUrl={verdict.phone.image_url} name={verdict.phone.name} size={64} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>
              {verdict.phone.brand_name}
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '800' }}>
              {verdict.phone.name}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              {verdict.verdict.subheadline}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text
              style={{
                color: getMatchColor(verdict.phone.match_percentage),
                fontSize: 26,
                fontWeight: '900',
              }}
            >
              {Math.round(verdict.phone.match_percentage)}%
            </Text>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 11 }}>match</Text>
          </View>
        </View>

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

        <View
          style={{
            gap: 4,
            padding: theme.spacing.sm,
            borderRadius: theme.radii.lg,
            borderWidth: 1,
            borderColor: theme.colors.stroke,
            backgroundColor: theme.colors.surfaceHigh,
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
            Recommendation price
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
            {formatCompactNaira(verdict.phone.lowest_price_ngn)}
          </Text>
          {budgetMessage ? (
            <Text
              style={{
                color:
                  verdict.budget_status === 'within_budget'
                    ? theme.colors.success
                    : theme.colors.warning,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              {budgetMessage}
            </Text>
          ) : null}
        </View>

        {verdict.phone.tags.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
            {verdict.phone.tags.slice(0, 4).map((tag) => (
              <InlinePill key={tag} label={tag} />
            ))}
          </View>
        ) : null}

        <DetailSection title="Why it works" items={verdict.phone.reasons} />
        <DetailSection title="Before you buy" items={verdict.phone.tradeoffs} />

        <AppButton fullWidth variant="secondary" onPress={() => onOpenPhone(verdict.phone.slug)}>
          View full specs
        </AppButton>
      </View>
    </SurfaceCard>
  )
}

const AlternativesSection = ({
  alternatives,
  hasVerdict,
  onOpenPhone,
}: {
  alternatives: AnalyzeResult['alternatives']
  hasVerdict: boolean
  onOpenPhone: (slug: string) => void
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <SectionIntro
      eyebrow="Alternatives"
      title={hasVerdict ? 'Better alternatives at your budget' : 'Consider these instead'}
      subtitle={
        hasVerdict
          ? 'These phones scored stronger for the same use case and budget.'
          : 'These are the strongest nearby options for what you asked.'
      }
    />

    {alternatives.map((phone, index) => (
      <Pressable key={phone.slug} onPress={() => onOpenPhone(phone.slug)}>
        {({ pressed }) => (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.sm,
              paddingTop: index === 0 ? 0 : theme.spacing.sm,
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: theme.colors.stroke,
              opacity: pressed ? 0.96 : 1,
            }}
          >
            <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={48} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>{phone.brand_name}</Text>
              <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>
                {phone.name}
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
                {formatCompactNaira(phone.lowest_price_ngn)}
              </Text>
              {phone.reasons[0] ? (
                <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                  {phone.reasons[0]}
                </Text>
              ) : null}
            </View>
            <Text
              style={{
                color: getMatchColor(phone.match_percentage),
                fontSize: 15,
                fontWeight: '800',
              }}
            >
              {Math.round(phone.match_percentage)}%
            </Text>
          </View>
        )}
      </Pressable>
    ))}
  </SurfaceCard>
)

export const AnalyzeParityContent = () => {
  const router = useRouter()
  const params = useLocalSearchParams<{ phone_slug?: string }>()
  const prefillPhoneSlug = Array.isArray(params.phone_slug)
    ? params.phone_slug[0]
    : params.phone_slug
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [selectedPhone, setSelectedPhone] = useState<PhoneSummary | null>(null)
  const [budget, setBudget] = useState<number | null>(null)
  const [customBudgetText, setCustomBudgetText] = useState('')
  const [usageType, setUsageType] = useState<(typeof USAGE_OPTIONS)[number]['slug'] | null>(null)
  const [prefillApplied, setPrefillApplied] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 250)
    return () => clearTimeout(timer)
  }, [query])

  const prefillPhoneQuery = useQuery({
    queryKey: ['analyze-prefill-phone', prefillPhoneSlug],
    queryFn: () => getPhoneBySlug(prefillPhoneSlug!),
    enabled: Boolean(prefillPhoneSlug) && !prefillApplied,
  })

  useEffect(() => {
    if (!prefillPhoneQuery.data || prefillApplied) return

    setSelectedPhone(prefillPhoneQuery.data)
    setQuery(prefillPhoneQuery.data.name)
    setPrefillApplied(true)
  }, [prefillApplied, prefillPhoneQuery.data])

  const searchQuery = useQuery({
    queryKey: ['analyze-phone-search', debouncedQuery],
    queryFn: () => searchPhones(debouncedQuery),
    enabled: debouncedQuery.length >= 2 && !selectedPhone && !prefillPhoneQuery.isLoading,
  })

  const analyzeMutation = useMutation({
    mutationFn: analyzePhone,
  })

  const customBudget = customBudgetText ? Number(customBudgetText) : null
  const activeBudget = customBudget ?? budget
  const canSubmit = Boolean(selectedPhone && activeBudget && usageType)
  const verdict = analyzeMutation.data?.verdict
  const alternatives = analyzeMutation.data?.alternatives ?? []
  const mustCheckPhone = verdict?.phone ?? selectedPhone
  const { width } = useWindowDimensions()
  const isCompact = width < 520

  return (
    <AppScreen
      eyebrow="Phone analyzer"
      title="Should I buy this phone?"
      subtitle="Analyze is for buyers who already have a specific phone in mind and want a clearer yes, no, or maybe before they spend."
    >
      <View style={{ gap: theme.spacing.md }}>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
          Decide checks fit, tradeoffs, and better alternatives against your budget and use case.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          <AnalyzeStartCard
            eyebrow="Need a recommendation?"
            title="Use the advisor instead"
            description="Start with the guided advisor when you are not yet sure which phone belongs on your shortlist."
            actionLabel="Open advisor"
            onPress={() => router.push('/assistant')}
          />
          <AnalyzeStartCard
            eyebrow="Timing first?"
            title="Check live deals today"
            description="Open the deals radar if a strong price cut is more likely to change your decision than the phone itself."
            actionLabel="Open today's shortlist"
            onPress={() => router.push('/deals/today' as never)}
          />
          <AnalyzeStartCard
            eyebrow="Two finalists?"
            title="Go straight to compare"
            description="Use Compare when your real question is which of two phones wins for your money."
            actionLabel="Compare phones"
            onPress={() => router.push('/compare')}
          />
          <AnalyzeStartCard
            eyebrow="Buying tokunbo?"
            title="Open the used checker"
            description="Use the used-phone checker when the real risk is seller trust, converted hardware, or whether a tokunbo offer is actually safe."
            actionLabel="Open used checker"
            onPress={() => router.push('/used/checker' as never)}
          />
        </View>
      </View>

      <SurfaceCard style={{ gap: theme.spacing.lg }}>
        <SectionIntro
          eyebrow="Analyzer setup"
          title="Tell Decide what you're considering"
          subtitle="Pick the phone, set the real budget, and define the main use case so the verdict stays grounded."
        />

        <View style={{ gap: theme.spacing.sm }}>
          <SectionLabel>Which phone are you considering?</SectionLabel>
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

          {!selectedPhone && prefillPhoneQuery.isLoading ? (
            <LoadingState
              align="start"
              title="Loading selected phone..."
              message="Pulling the phone detail you opened so Analyze can start from the right device."
            />
          ) : null}

          {!selectedPhone && prefillPhoneQuery.isError ? (
            <ErrorState
              align="start"
              title="Could not preload this phone"
              message={(prefillPhoneQuery.error as Error).message}
              actions={[
                {
                  label: 'Try again',
                  onPress: () => void prefillPhoneQuery.refetch(),
                },
              ]}
            />
          ) : null}

          {!selectedPhone && searchQuery.isLoading ? (
            <LoadingState
              align="start"
              title="Searching phones..."
              message="Looking through the Decide catalog for the phone you typed."
            />
          ) : null}

          {!selectedPhone && searchQuery.isError ? (
            <ErrorState
              align="start"
              title="Could not search phones"
              message={(searchQuery.error as Error).message}
              actions={[
                {
                  label: 'Try again',
                  onPress: () => void searchQuery.refetch(),
                },
              ]}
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
          ) : !selectedPhone && debouncedQuery.length >= 2 && !searchQuery.isLoading && !searchQuery.isError ? (
            <EmptyState
              align="start"
              eyebrow="No matches found"
              title="We could not find that phone in the Decide catalog"
              message="Try a simpler phone name, or open Browse if you want to inspect the catalog first."
              actions={[
                {
                  label: 'Browse phones',
                  onPress: () => router.push('/phones'),
                },
              ]}
            />
          ) : null}
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <SectionLabel>Your budget</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
            {QUICK_BUDGETS.map((preset) => (
              <ChoiceChip
                key={preset.value}
                label={preset.label}
                active={budget === preset.value}
                onPress={() => {
                  setBudget(preset.value)
                  setCustomBudgetText('')
                }}
              />
            ))}
          </View>

          <TextInput
            keyboardType="number-pad"
            placeholder="Or type a custom amount"
            placeholderTextColor={theme.colors.inkMuted}
            value={customBudgetText}
            onChangeText={(value) => {
              setCustomBudgetText(value.replace(/[^\d]/g, ''))
              setBudget(null)
            }}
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
          <SectionLabel>Main use case</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
            {USAGE_OPTIONS.map((usage) => (
              <Pressable key={usage.slug} onPress={() => setUsageType(usage.slug)} style={{ width: isCompact ? '100%' : '48%' }}>
                {({ pressed }) => (
                  <SurfaceCard
                    style={{
                      gap: 4,
                      minHeight: 96,
                      opacity: pressed ? 0.96 : 1,
                      borderColor: usageType === usage.slug ? theme.colors.accentBrand : theme.colors.stroke,
                      backgroundColor:
                        usageType === usage.slug ? theme.colors.accentSubtle : theme.colors.surface,
                    }}
                  >
                    <Text
                      style={{
                        color:
                          usageType === usage.slug ? theme.colors.accentBrand : theme.colors.inkMuted,
                        fontSize: 12,
                        fontWeight: '800',
                      }}
                    >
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
            if (!selectedPhone || !activeBudget || !usageType) return
            analyzeMutation.mutate({
              phone_slug: selectedPhone.slug,
              budget: activeBudget,
              usage_type: usageType,
            })
          }}
        >
          Analyze this phone
        </AppButton>
      </SurfaceCard>

      {analyzeMutation.isError ? (
        <ErrorState
          align="start"
          title="Analyze could not finish this verdict"
          message={(analyzeMutation.error as Error).message}
          actions={[
            {
              label: 'Try again',
              onPress: () => {
                if (!selectedPhone || !activeBudget || !usageType) return

                analyzeMutation.mutate({
                  phone_slug: selectedPhone.slug,
                  budget: activeBudget,
                  usage_type: usageType,
                })
              },
            },
          ]}
        />
      ) : null}

      {analyzeMutation.data?.dealbreaker ? (
        <DealbreakerCard message={analyzeMutation.data.dealbreaker.message} />
      ) : null}

      {analyzeMutation.data ? (
        <View style={{ gap: theme.spacing.lg }}>
          <SectionIntro
            eyebrow="Analysis result"
            title={verdict ? 'Decide verdict' : 'Closest stronger options'}
            subtitle={
              verdict
                ? 'This is the clearest read Decide can give with your current budget and use case.'
                : 'No clean verdict surfaced, so Decide is leaning on the strongest nearby alternatives instead.'
            }
          />

          {verdict ? (
            <VerdictCard
              verdict={verdict}
              budget={activeBudget ?? 0}
              onOpenPhone={(slug) => router.push({ pathname: '/phones/[slug]', params: { slug } })}
            />
          ) : null}

          {mustCheckPhone ? (
            <MustCheckPanel
              osType={mustCheckPhone.os_type}
              brandName={mustCheckPhone.brand_name}
              phoneName={mustCheckPhone.name}
            />
          ) : null}

          {alternatives.length > 0 ? (
            <AlternativesSection
              alternatives={alternatives}
              hasVerdict={Boolean(verdict)}
              onOpenPhone={(slug) => router.push({ pathname: '/phones/[slug]', params: { slug } })}
            />
          ) : null}
        </View>
      ) : null}
    </AppScreen>
  )
}


