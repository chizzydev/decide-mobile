import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'

import { getMarketplaceLeads, getPriceDropRadar } from '@/api/market'
import { getFeaturedPhones, getPhones } from '@/api/phones'
import { MarketplaceLeadFeed } from '@/components/market/MarketplaceLeadFeed'
import { CatalogParityPhoneCard } from '@/components/phone/CatalogParityPhoneCard'
import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'
import type { PhoneSummary, PriceDropRadarItem } from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'

const BUDGET_WATCH_CAP_NGN = 250_000
const HOME_RADAR_LIMIT = 50
const HOME_MARKETPLACE_LEAD_LIMIT = 50

const formatRelativeScan = (value: string | null | undefined) => {
  if (!value) return 'Waiting'

  const parsed = Date.parse(value)
  if (Number.isNaN(parsed)) return 'Recently'

  const minutes = Math.max(0, Math.round((Date.now() - parsed) / 60_000))
  if (minutes < 2) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`

  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hr ago`

  return `${Math.round(hours / 24)} days ago`
}

const StatTile = ({ label, value }: { label: string; value: string }) => (
  <SurfaceCard style={{ flex: 1, minWidth: 120, backgroundColor: '#FFFFFFCC' }}>
    <Text
      style={{
        color: theme.colors.inkMuted,
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1.4,
        textTransform: 'uppercase',
      }}
    >
      {label}
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 20, fontWeight: '900', marginTop: 6 }}>
      {value}
    </Text>
  </SurfaceCard>
)

const ActionCard = ({
  eyebrow,
  title,
  body,
  cta,
  onPress,
}: {
  eyebrow: string
  title: string
  body: string
  cta: string
  onPress: () => void
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <Text
      style={{
        color: theme.colors.accentBrand,
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 1.8,
        textTransform: 'uppercase',
      }}
    >
      {eyebrow}
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 20, fontWeight: '900', lineHeight: 25 }}>
      {title}
    </Text>
    <Text style={{ color: theme.colors.inkSoft, fontSize: 15, lineHeight: 22 }}>{body}</Text>
    <AppButton variant="ghost" onPress={onPress}>
      {cta}
    </AppButton>
  </SurfaceCard>
)

const SectionHeader = ({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string
  title: string
  subtitle?: string
}) => (
  <View style={{ gap: 4 }}>
    <Text
      style={{
        color: theme.colors.accentBrand,
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 1.8,
        textTransform: 'uppercase',
      }}
    >
      {eyebrow}
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '900', lineHeight: 28 }}>
      {title}
    </Text>
    {subtitle ? (
      <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 21 }}>
        {subtitle}
      </Text>
    ) : null}
  </View>
)

const START_PATHS = [
  {
    eyebrow: 'Guided path',
    title: 'Need a phone recommendation from scratch?',
    description: 'Use Advisor when you know your budget and priorities but not the exact phone yet.',
    highlight: 'first-time shoppers and undecided buyers',
    actionLabel: 'Start guided advisor',
    href: '/assistant',
  },
  {
    eyebrow: 'Deals first',
    title: 'Already tracking price cuts?',
    description: 'Open the daily radar when timing matters more than browsing every phone in the catalog.',
    highlight: 'buyers waiting for a strong live drop before purchasing',
    actionLabel: "Open today's shortlist",
    href: '/deals/today',
  },
  {
    eyebrow: 'Direct verdict',
    title: 'Already have a phone in mind?',
    description: 'Jump straight into Analyze if you want a cleaner yes, no, or maybe on one specific model.',
    highlight: 'quick tradeoff checks and better-alternative discovery',
    actionLabel: 'Analyze a phone',
    href: '/analyze',
  },
  {
    eyebrow: 'Head to head',
    title: 'Choosing between two phones?',
    description: 'Go straight to Compare when your shortlist is already down to two finalists.',
    highlight: 'buyers deciding which option wins for their money',
    actionLabel: 'Compare two phones',
    href: '/compare',
  },
] as const

const HOW_TO_DECIDE = [
  {
    eyebrow: 'Home',
    title: 'Start from the market',
    description:
      'Use Home for live drops, Jiji leads, and quick paths into the main tools. Tap any phone name or card when you want the full phone page.',
  },
  {
    eyebrow: 'Advisor',
    title: 'Guided first, AI when needed',
    description:
      'Advisor starts on Guided. Tap AI Agent if you want to ask in your own words instead.',
  },
  {
    eyebrow: 'Browse',
    title: 'Search and filter phones',
    description:
      'All OS means Android and iPhone. Use Brands if you already have a brand in mind, then tap a phone card to open details.',
  },
  {
    eyebrow: 'Watchlist',
    title: 'Use the heart to save phones',
    description:
      'Tap the heart on a phone to save it. To see saved phones, tap the round button with the first letter or letters of your name at the top, then open Watchlist.',
  },
  {
    eyebrow: 'Alerts',
    title: 'Set alerts from phone details',
    description:
      'Open a phone you like, scroll below the prices and market context, then tap Set alert to track a target price.',
  },
  {
    eyebrow: 'Compare',
    title: 'Compare from Browse',
    description:
      'Search for phones in Browse, open a phone card, then use Compare when you want a head-to-head decision.',
  },
] as const

const HOW_IT_WORKS = [
  {
    eyebrow: 'Preferences first',
    title: 'Tell Decide what matters',
    description: 'Start from your budget, OS, brand preference, and what you care about most right now.',
  },
  {
    eyebrow: 'Decision layer',
    title: 'Decide scores the field',
    description: 'The engine weighs value, pricing, support, and risk so the shortlist is sharper than a plain spec sort.',
  },
  {
    eyebrow: 'Buy smarter',
    title: 'Check timing before you pay',
    description: 'Use live price drops, Jiji context, verdict pages, and store freshness before you commit.',
  },
] as const

const DIFFERENTIATORS = [
  ['Pricing', 'Real Nigerian prices', 'Tracked from Jumia and Slot, with Jiji kept as a separate marketplace lane.'],
  ['Risk', 'Gray-market warnings', 'Decide flags support, repair, seller, and market risks before money moves.'],
  ['Verdicts', 'Honest phone verdicts', 'Buy-now-or-wait and still-worth-it pages turn raw data into clearer advice.'],
  ['Support', 'Local support reality', 'Repair access and update runway matter long after the unboxing.'],
  ['Ranking', 'Decision-first ordering', 'Recommendations prioritize fit, value, timing, and ownership context.'],
] as const

const BUDGET_RANGES = [
  { label: 'Entry', display: 'Under ₦80k', max: 80_000 },
  { label: 'Mid-range', display: '₦80k - ₦150k', max: 150_000 },
  { label: 'Premium', display: '₦150k - ₦300k', max: 300_000 },
  { label: 'High-end', display: '₦300k - ₦500k', max: 500_000 },
  { label: 'Flagship', display: '₦500k+', max: 10_000_000 },
] as const

const StartPathCard = ({
  path,
  index,
  onPress,
}: {
  path: (typeof START_PATHS)[number]
  index: number
  onPress: () => void
}) => (
  <SurfaceCard style={{ gap: theme.spacing.md, borderColor: index === 0 ? '#99F6E4' : theme.colors.stroke }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm }}>
      <View style={{ flex: 1, gap: theme.spacing.xs }}>
        <Text
          style={{
            color: theme.colors.accentBrand,
            fontSize: 11,
            fontWeight: '900',
            letterSpacing: 1.8,
            textTransform: 'uppercase',
          }}
        >
          {path.eyebrow}
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 19, fontWeight: '900', lineHeight: 24 }}>
          {path.title}
        </Text>
      </View>
      <InlinePill label={`0${index + 1}`} tone="accent" />
    </View>
    <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 21 }}>
      {path.description}
    </Text>
    <SurfaceCard style={{ backgroundColor: theme.colors.surfaceHigh }}>
      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        <Text style={{ color: theme.colors.ink, fontWeight: '900' }}>Best for: </Text>
        {path.highlight}
      </Text>
    </SurfaceCard>
    <AppButton variant={index === 0 ? 'primary' : 'ghost'} onPress={onPress}>
      {path.actionLabel}
    </AppButton>
  </SurfaceCard>
)

const HowToDecideCard = ({
  item,
  index,
}: {
  item: (typeof HOW_TO_DECIDE)[number]
  index: number
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm, backgroundColor: '#FFFFFFE6' }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md }}>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.accentSubtle,
        }}
      >
        <Text style={{ color: theme.colors.accentBrand, fontSize: 18, fontWeight: '900' }}>
          {index + 1}
        </Text>
      </View>
      <View style={{ flex: 1, gap: theme.spacing.xs }}>
        <Text
          style={{
            color: theme.colors.accentBrand,
            fontSize: 11,
            fontWeight: '900',
            letterSpacing: 1.6,
            textTransform: 'uppercase',
          }}
        >
          {item.eyebrow}
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 19, fontWeight: '900', lineHeight: 24 }}>
          {item.title}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 21 }}>
          {item.description}
        </Text>
      </View>
    </View>
  </SurfaceCard>
)

const ownershipLabel = (deal: PriceDropRadarItem | null) => {
  const ownership = deal?.ownership
  if (!ownership) return null

  const support = ownership.longevity_signal.support_outlook
  const repair = ownership.repair_support_signal.outlook
  const resale = ownership.resale_value_signal.outlook

  return [
    support === 'strong' || support === 'good' ? 'Strong support' : support === 'limited' ? 'Limited support' : support === 'expired' ? 'Support ending' : 'Support unclear',
    repair === 'strong' ? 'Repair friendly' : repair === 'fair' ? 'Repair mixed' : repair === 'weak' ? 'Repair risk' : 'Repair unclear',
    resale === 'strong' ? 'Resale strong' : resale === 'fair' ? 'Resale fair' : resale === 'weak' ? 'Resale weak' : 'Resale unclear',
  ]
}

const MarketInsightCard = ({
  eyebrow,
  title,
  description,
  cta,
  onPress,
  deal,
}: {
  eyebrow: string
  title: string
  description: string
  cta: string
  onPress: () => void
  deal: PriceDropRadarItem | null
}) => {
  const labels = ownershipLabel(deal)

  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <SectionHeader eyebrow={eyebrow} title={title} />
      <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 21 }}>{description}</Text>
      {labels ? (
        <SurfaceCard style={{ gap: theme.spacing.xs, backgroundColor: theme.colors.surfaceHigh }}>
          <Text
            style={{
              color: theme.colors.accentBrand,
              fontSize: 11,
              fontWeight: '900',
              letterSpacing: 1.2,
              textTransform: 'uppercase',
            }}
          >
            Long-term ownership
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
            {labels.map((label) => (
              <InlinePill key={label} label={label} tone={label.includes('risk') || label.includes('ending') ? 'muted' : 'accent'} />
            ))}
          </View>
        </SurfaceCard>
      ) : null}
      <AppButton variant="ghost" onPress={onPress}>
        {cta}
      </AppButton>
    </SurfaceCard>
  )
}

const SimpleStepCard = ({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) => (
  <SurfaceCard style={{ flex: 1, minWidth: 190, gap: theme.spacing.xs }}>
    <Text
      style={{
        color: theme.colors.accentBrand,
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 1.4,
        textTransform: 'uppercase',
      }}
    >
      {eyebrow}
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900' }}>{title}</Text>
    <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>{description}</Text>
  </SurfaceCard>
)

const CompareSuggestionCard = ({
  left,
  right,
  onPress,
}: {
  left: PhoneSummary
  right: PhoneSummary
  onPress: () => void
}) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <SectionHeader
      eyebrow="Featured head-to-head"
      title={`${left.name} vs ${right.name}`}
      subtitle="If two phones keep surviving your first look, move them into a direct showdown instead of reopening the catalog from scratch."
    />
    <AppButton variant="ghost" onPress={onPress}>
      Open comparison
    </AppButton>
  </SurfaceCard>
)

const BudgetRangeCard = ({
  label,
  display,
  onPress,
}: {
  label: string
  display: string
  onPress: () => void
}) => (
  <SurfaceCard style={{ flex: 1, minWidth: 120, gap: theme.spacing.xs }}>
    <Text
      style={{
        color: theme.colors.inkMuted,
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 1,
        textTransform: 'uppercase',
      }}
    >
      {label}
    </Text>
    <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900' }}>{display}</Text>
    <AppButton variant="ghost" onPress={onPress}>
      Browse
    </AppButton>
  </SurfaceCard>
)

const QuickAccessCard = ({
  eyebrow,
  title,
  body,
  badge,
  onPress,
}: {
  eyebrow: string
  title: string
  body: string
  badge: string
  onPress: () => void
}) => (
  <SurfaceCard style={{ flex: 1, minWidth: 150, gap: theme.spacing.sm }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm }}>
      <Text
        style={{
          color: theme.colors.inkMuted,
          fontSize: 11,
          fontWeight: '900',
          letterSpacing: 1,
          textTransform: 'uppercase',
        }}
      >
        {eyebrow}
      </Text>
      <InlinePill label={badge} tone="accent" />
    </View>
    <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '900' }}>{title}</Text>
    <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>{body}</Text>
    <AppButton variant="ghost" onPress={onPress}>
      Open
    </AppButton>
  </SurfaceCard>
)

export const HomeScreen = () => {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const radarQuery = useQuery({
    queryKey: ['home-price-drop-radar', HOME_RADAR_LIMIT],
    queryFn: () => getPriceDropRadar({ limit: HOME_RADAR_LIMIT, min_drop_ngn: 5000 }),
    staleTime: 60_000,
  })
  const marketplaceQuery = useQuery({
    queryKey: ['home-marketplace-leads', HOME_MARKETPLACE_LEAD_LIMIT],
    queryFn: () => getMarketplaceLeads(HOME_MARKETPLACE_LEAD_LIMIT),
    staleTime: 60_000,
  })
  const featuredQuery = useQuery({
    queryKey: ['home-featured-phones'],
    queryFn: getFeaturedPhones,
    staleTime: 5 * 60_000,
  })
  const catalogQuery = useQuery({
    queryKey: ['home-catalog-phones'],
    queryFn: () => getPhones({ limit: 18 }),
    staleTime: 5 * 60_000,
  })

  const deals = radarQuery.data?.deals ?? []
  const combinedCuts = useMemo(
    () => deals.reduce((total, deal) => total + Math.abs(deal.change_amount_ngn ?? 0), 0),
    [deals]
  )
  const freshestScan = useMemo(() => {
    const newest = deals
      .map((deal) => deal.scraped_at)
      .filter(Boolean)
      .sort((a, b) => Date.parse(b) - Date.parse(a))[0]
    return formatRelativeScan(newest ?? radarQuery.data?.generated_at)
  }, [deals, radarQuery.data?.generated_at])
  const biggestMove = deals[0]
  const budgetLead = deals.find((deal) => deal.current_price_ngn <= BUDGET_WATCH_CAP_NGN) ?? null
  const freshestLead = [...deals].sort((a, b) => Date.parse(b.scraped_at) - Date.parse(a.scraped_at))[0] ?? null
  const showcasePhones = useMemo(() => {
    const seen = new Set<number>()
    return [...(featuredQuery.data ?? []), ...(catalogQuery.data ?? [])]
      .filter((phone) => {
        if (seen.has(phone.id)) return false
        seen.add(phone.id)
        return true
      })
      .slice(0, 6)
  }, [catalogQuery.data, featuredQuery.data])
  const comparePair = showcasePhones.length >= 2 ? [showcasePhones[0], showcasePhones[1]] as const : null

  return (
    <AppScreen
      eyebrow="Market intelligence"
      title="Stop guessing. Start with the market."
      subtitle="Decide helps Nigerian buyers move from vague phone shopping to clear purchase decisions with live price movement, verdict pages, marketplace context, and local support signals."
    >
      <SurfaceCard
        style={{
          gap: theme.spacing.lg,
          backgroundColor: theme.colors.accentSubtle,
          borderColor: '#99F6E4',
        }}
      >
        <View style={{ gap: theme.spacing.sm }}>
          <AppButton fullWidth onPress={() => router.push('/assistant')}>
            Find my phone
          </AppButton>
          <AppButton fullWidth variant="secondary" onPress={() => router.push('/deals/today')}>
            Open deals today
          </AppButton>
          <AppButton fullWidth variant="ghost" onPress={() => router.push('/phones')}>
            Browse phones
          </AppButton>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          <StatTile label="Live drops" value={String(deals.length)} />
          <StatTile label="Combined cuts" value={formatCompactNaira(combinedCuts)} />
          <StatTile label="Jiji leads" value={String(marketplaceQuery.data?.offers.length ?? 0)} />
          <StatTile label="Freshest scan" value={freshestScan} />
        </View>
      </SurfaceCard>

      <MarketplaceLeadFeed
        offers={marketplaceQuery.data?.offers ?? []}
        compact
        status={
          marketplaceQuery.isError
            ? 'unavailable'
            : marketplaceQuery.isLoading
              ? 'empty'
              : marketplaceQuery.data?.offers.length
                ? 'ready'
                : 'empty'
        }
        title="Jiji bargain radar"
        description="A separate lane for Nigerian bargain hunters. Jiji is useful, but it stays apart from trusted Jumia and Slot price truth."
      />

      <View style={{ gap: theme.spacing.md }}>
        <SectionHeader
          eyebrow="How to use Decide"
          title="Tap these places when you need the next step"
          subtitle="A quick guide for finding phones, saving options, setting alerts, and comparing choices."
        />
        {HOW_TO_DECIDE.map((item, index) => (
          <HowToDecideCard key={item.eyebrow} item={item} index={index} />
        ))}
      </View>

      <View style={{ gap: theme.spacing.md }}>
        <SectionHeader
          eyebrow="Start here"
          title="Choose the Decide path that matches how you shop"
          subtitle="Some buyers need a recommendation from scratch. Others already have a phone, a budget ceiling, or two finalists."
        />
        {START_PATHS.map((path, index) => (
          <StartPathCard
            key={path.href}
            path={path}
            index={index}
            onPress={() => router.push(path.href as never)}
          />
        ))}
      </View>

      <View style={{ gap: theme.spacing.md }}>
        <SectionHeader
          eyebrow="Market pulse"
          title="Start with what moved, not just what is popular"
          subtitle="These are the strongest live signals Decide sees right now. Use them to enter the catalog with sharper timing and better context."
        />
        <MarketInsightCard
          eyebrow="Biggest live drop"
          title={biggestMove?.phone_name ?? 'Waiting for the next standout move'}
          description={
            biggestMove
              ? `${biggestMove.store} just moved this phone down by ${formatCompactNaira(Math.abs(biggestMove.change_amount_ngn))}. It now sits at ${formatCompactNaira(biggestMove.current_price_ngn)}, which makes it a strong timing check before you buy.`
              : 'Once the next qualifying price cut lands, Decide will surface it here first.'
          }
          cta={biggestMove ? 'View phone' : 'Open deals'}
          onPress={() =>
            biggestMove
              ? router.push({ pathname: '/phones/[slug]', params: { slug: biggestMove.phone_slug } } as never)
              : router.push('/deals' as never)
          }
          deal={biggestMove ?? null}
        />
        <MarketInsightCard
          eyebrow="Budget watch"
          title={budgetLead?.phone_name ?? `No live pick under ${formatCompactNaira(BUDGET_WATCH_CAP_NGN)}`}
          description={
            budgetLead
              ? `Currently ${formatCompactNaira(budgetLead.current_price_ngn)} after a ${formatCompactNaira(Math.abs(budgetLead.change_amount_ngn))} drop. Good place to start if affordability matters before everything else.`
              : 'Budget-led drops still surface here once the live radar catches a better move inside this range.'
          }
          cta={budgetLead ? 'Read verdict' : 'Browse budget phones'}
          onPress={() =>
            budgetLead
              ? router.push({ pathname: '/buy-now-or-wait/[slug]', params: { slug: budgetLead.phone_slug } } as never)
              : router.push(`/phones?max_price=${BUDGET_WATCH_CAP_NGN}` as never)
          }
          deal={budgetLead}
        />
        <MarketInsightCard
          eyebrow="Freshest tracked signal"
          title={freshestLead?.phone_name ?? 'Fresh updates land here'}
          description={
            freshestLead
              ? `Latest tracked refresh came from ${freshestLead.store} ${formatRelativeScan(freshestLead.scraped_at)}. Decide can tell you whether the move is worth acting on now.`
              : 'When the next fresh store-side shift lands, this card will point straight at it.'
          }
          cta={freshestLead ? 'Check buy or wait' : 'Open today'}
          onPress={() =>
            freshestLead
              ? router.push({ pathname: '/buy-now-or-wait/[slug]', params: { slug: freshestLead.phone_slug } } as never)
              : router.push('/deals/today' as never)
          }
          deal={freshestLead}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          <AppButton onPress={() => router.push('/deals/today' as never)}>Open today's shortlist</AppButton>
          <AppButton variant="secondary" onPress={() => router.push('/deals' as never)}>View full radar</AppButton>
        </View>
      </View>

      <View style={{ gap: theme.spacing.md }}>
        <SectionHeader
          eyebrow="Showcase workflow"
          title="Start from a broader mix, not one brand lane"
          subtitle="Save the phones that still look strong, then let Watchlist and Compare narrow the field properly."
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          <SimpleStepCard eyebrow="Step 1" title="Save likely finalists" description="As soon as a phone looks promising, save it instead of trusting memory or browser tabs." />
          <SimpleStepCard eyebrow="Step 2" title="Open your watchlist" description="Review saved phones in one place, set alerts, and see which picks still need protection." />
          <SimpleStepCard eyebrow="Step 3" title="Compare the strongest two" description="Once two phones keep surviving the shortlist, move them into a direct head-to-head page." />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          <AppButton onPress={() => router.push('/saved' as never)}>Open watchlist</AppButton>
          <AppButton variant="secondary" onPress={() => router.push('/compare' as never)}>Compare finalists</AppButton>
        </View>
      </View>

      <View style={{ gap: theme.spacing.md }}>
        <SectionHeader
          eyebrow="Worth starting with"
          title="Curated phones with live Decide context"
          subtitle="A cross-brand mix carrying live Nigerian price movement and quick Decide cues before you open the detail page."
        />

        {featuredQuery.isLoading || catalogQuery.isLoading ? (
          <SurfaceCard>
            <Text style={{ color: theme.colors.inkSoft }}>Loading featured phones...</Text>
          </SurfaceCard>
        ) : featuredQuery.isError && catalogQuery.isError ? (
          <SurfaceCard>
            <Text style={{ color: theme.colors.warning }}>
              Featured phones could not load. The market lanes above are still available.
            </Text>
          </SurfaceCard>
        ) : (
          <View style={{ gap: theme.spacing.sm }}>
            {showcasePhones.map((phone) => (
              <CatalogParityPhoneCard
                key={phone.id}
                phone={phone}
                caption="Open the detail page for trusted prices, Jiji context, alerts, and verdicts."
              />
            ))}
          </View>
        )}
      </View>

      {comparePair ? (
        <CompareSuggestionCard
          left={comparePair[0]}
          right={comparePair[1]}
          onPress={() =>
            router.push({
              pathname: '/compare',
              params: {
                slug_a: comparePair[0].slug,
                slug_b: comparePair[1].slug,
              },
            } as never)
          }
        />
      ) : null}

      <View style={{ gap: theme.spacing.md }}>
        <SectionHeader
          eyebrow="How it works"
          title="Three steps to a clearer decision"
        />
        {HOW_IT_WORKS.map((step, index) => (
          <SimpleStepCard
            key={step.title}
            eyebrow={`${index + 1}. ${step.eyebrow}`}
            title={step.title}
            description={step.description}
          />
        ))}
      </View>

      <View style={{ gap: theme.spacing.md }}>
        <SectionHeader
          eyebrow="Why Decide"
          title="Built for the way Nigerians actually buy phones"
        />
        {DIFFERENTIATORS.map(([eyebrow, title, description]) => (
          <SimpleStepCard key={title} eyebrow={eyebrow} title={title} description={description} />
        ))}
      </View>

      <SurfaceCard style={{ gap: theme.spacing.md, backgroundColor: theme.colors.accentSubtle, borderColor: '#99F6E4' }}>
        <SectionHeader
          eyebrow="Phone analyzer"
          title="Already have a phone in mind?"
          subtitle="Search one model, add your budget, and get a direct read on price timing, ownership risk, and better alternatives."
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          {[
            'Match score grounded in fit, not hype',
            'Clear reasons why it works or misses',
            'Gray-market and aging-device warnings',
            'Better alternatives when the current pick is weak',
          ].map((text) => (
            <Text key={text} style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 21 }}>
              • {text}
            </Text>
          ))}
        </View>
        <SurfaceCard style={{ gap: theme.spacing.xs, backgroundColor: theme.colors.surfaceHigh }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm }}>
            <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '900', flex: 1 }}>
              Example read: Samsung Galaxy A55 5G
            </Text>
            <Text style={{ color: theme.colors.accentBrand, fontSize: 20, fontWeight: '900' }}>87%</Text>
          </View>
          <InlinePill label="Fits your budget with room left over" tone="accent" />
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            Strong camera and local Samsung support, but still check live price timing before buying.
          </Text>
        </SurfaceCard>
        <AppButton onPress={() => router.push('/analyze' as never)}>Analyze a phone</AppButton>
      </SurfaceCard>

      <View style={{ gap: theme.spacing.md }}>
        <SectionHeader eyebrow="Every budget" title={`From ${formatFullNaira(30000)} to ${formatCompactNaira(800000)}+`} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          {BUDGET_RANGES.map((range) => (
            <BudgetRangeCard
              key={range.label}
              label={range.label}
              display={range.display}
              onPress={() => router.push(`/phones?max_price=${range.max}` as never)}
            />
          ))}
        </View>
      </View>

      <SurfaceCard style={{ gap: theme.spacing.md, alignItems: 'stretch' }}>
        <SectionHeader
          eyebrow="Ready to decide?"
          title="Buy with a clearer read than you had before you opened Decide"
          subtitle="Start with Advisor, the live radar, or Analyzer. The point is to leave with a sharper buying decision."
        />
        <View style={{ gap: theme.spacing.sm }}>
          <AppButton fullWidth onPress={() => router.push('/assistant' as never)}>Find my phone</AppButton>
          <AppButton fullWidth variant="secondary" onPress={() => router.push('/deals/today' as never)}>Open deals today</AppButton>
          <AppButton fullWidth variant="ghost" onPress={() => router.push('/analyze' as never)}>Analyze a phone</AppButton>
        </View>
      </SurfaceCard>

      <SurfaceCard style={{ gap: theme.spacing.md }}>
        <View style={{ gap: 4 }}>
          <Text
            style={{
              color: theme.colors.accentBrand,
              fontSize: 11,
              fontWeight: '900',
              letterSpacing: 1.8,
              textTransform: 'uppercase',
            }}
          >
            Quick access
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '900' }}>
            More ways to use Decide
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 21 }}>
            Open brands, saved phones, alerts, and account tools from Home so Advisor can stay focused on advice.
          </Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          <QuickAccessCard
            eyebrow="Brands"
            badge="B"
            title="Browse brands"
            body="Start with the maker first."
            onPress={() => router.push('/brands' as never)}
          />
          <QuickAccessCard
            eyebrow="Saved"
            badge="S"
            title="Saved phones"
            body={user ? 'Return to your shortlist.' : 'Sign in to keep a shortlist.'}
            onPress={() =>
              user
                ? router.push('/saved' as never)
                : router.push('/login?redirectTo=%2Fsaved' as never)
            }
          />
          <QuickAccessCard
            eyebrow="Alerts"
            badge="A"
            title="Price alerts"
            body={user ? 'Manage tracked price drops.' : 'Sign in to track price drops.'}
            onPress={() =>
              user
                ? router.push('/alerts' as never)
                : router.push('/login?redirectTo=%2Falerts' as never)
            }
          />
          <QuickAccessCard
            eyebrow={user ? 'Account' : 'Access'}
            badge={user ? 'ME' : 'IN'}
            title={user ? 'My account' : 'Sign in'}
            body={user ? 'Profile, security, and sessions.' : 'Open your Decide account.'}
            onPress={() =>
              user
                ? router.push('/account' as never)
                : router.push('/login?redirectTo=%2Faccount' as never)
            }
          />
        </View>
      </SurfaceCard>
    </AppScreen>
  )
}
