import { useMemo, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'expo-router'
import { Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from 'react-native'

import { decide } from '@/api/agent'
import { ANDROID_BRANDS, BUDGET_TIERS, PRIORITY_OPTIONS, USAGE_OPTIONS } from '@/constants/assistant'
import { theme } from '@/constants/theme'
import { AppWordmark } from '@/components/layout/AppWordmark'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { ScoreBarGroup } from '@/components/phone/ScoreBarGroup'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { useAssistant } from '@/features/assistant/hooks/useAssistant'
import { useCompareStore } from '@/features/compare/state/compare-store'
import { AgentAmbiguousResponse, AgentPresentationAction, AgentSuccessResponse, RecommendationResult, ScoredPhone } from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'
import { getMatchColor } from '@/utils/matchTone'

type AssistantMode = 'guided' | 'agent'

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
          <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '800' }}>{icon}</Text>
        ) : null}
        <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>{label}</Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 21 }}>{description}</Text>
      </SurfaceCard>
    )}
  </Pressable>
)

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

const getResultsHeading = (result: RecommendationResult) => {
  const isFallback = result.recommendation_meta.recommendation_type === 'best_available'

  if (isFallback) {
    return {
      eyebrow: 'Closest viable option',
      title: `No strong phone fits cleanly under ${formatFullNaira(result.preferences.budget_max)}`,
      subtitle:
        'Your stricter filters removed the easier cheaper picks, so this is the closest credible fallback rather than a clean best-fit match.',
    }
  }

  return {
    eyebrow: 'Your results',
    title:
      result.recommendations.length === 1
        ? 'Your best match'
        : `Your top ${Math.min(3, result.recommendations.length)} matches`,
    subtitle: `Ranked by how well they fit your priorities for ${result.preferences.usage_type}.`,
  }
}

const AgentActionList = ({ actions }: { actions: AgentPresentationAction[] }) => {
  if (actions.length === 0) return null

  return (
    <SurfaceCard style={{ gap: theme.spacing.xs }}>
      <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>Suggested next actions</Text>
      {actions.map((action) => (
        <Text key={`${action.type}-${action.label}`} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          • {action.label}
        </Text>
      ))}
    </SurfaceCard>
  )
}

const RecommendationCard = ({
  phone,
  rank,
  isFallback,
}: {
  phone: ScoredPhone
  rank: number
  isFallback: boolean
}) => {
  const addPhone = useCompareStore((state) => state.addPhone)
  const removePhone = useCompareStore((state) => state.removePhone)
  const isInTray = useCompareStore((state) => state.isInTray(phone.slug))
  const isTrayFull = useCompareStore((state) => state.isTrayFull())

  return (
    <SurfaceCard style={{ gap: theme.spacing.md, overflow: 'hidden', padding: 0 }}>
      {rank === 1 ? (
        <View style={{ backgroundColor: theme.colors.accentSubtle, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xs }}>
          <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>
            {isFallback ? 'Closest viable pick' : 'Best match'}
          </Text>
        </View>
      ) : null}

      <View style={{ padding: theme.spacing.md, gap: theme.spacing.md }}>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={64} featured={rank === 1} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>{phone.brand_name}</Text>
            <Text style={{ color: theme.colors.ink, fontSize: 17, fontWeight: '800' }}>{phone.name}</Text>
            {phone.tags.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
                {phone.tags.slice(0, 2).map((tag) => (
                  <InlinePill key={tag} label={tag} />
                ))}
              </View>
            ) : null}
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text style={{ color: getMatchColor(phone.match_percentage), fontSize: 24, fontWeight: '900' }}>
              {Math.round(phone.match_percentage)}%
            </Text>
            <Text style={{ color: theme.colors.inkMuted, fontSize: 11 }}>match</Text>
          </View>
        </View>

        {phone.lowest_price_ngn != null ? (
          <View
            style={{
              gap: 2,
              borderWidth: 1,
              borderColor: theme.colors.stroke,
              borderRadius: theme.radii.lg,
              backgroundColor: theme.colors.surfaceHigh,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
            }}
          >
            <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' }}>
              Recommendation price
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
              {formatCompactNaira(phone.lowest_price_ngn)}
            </Text>
          </View>
        ) : null}

        <ScoreBarGroup
          scores={{
            battery: phone.score_battery,
            camera: phone.score_camera,
            performance: phone.score_performance,
            build: phone.score_build,
          }}
        />

        {phone.reasons.length > 0 ? (
          <View style={{ gap: theme.spacing.xs }}>
            <SectionEyebrow>Why it works</SectionEyebrow>
            {phone.reasons.slice(0, 3).map((reason) => (
              <Text key={reason} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                • {reason}
              </Text>
            ))}
          </View>
        ) : null}

        {phone.tradeoffs.length > 0 ? (
          <View style={{ gap: theme.spacing.xs }}>
            <SectionEyebrow>Before you buy</SectionEyebrow>
            {phone.tradeoffs.slice(0, 2).map((tradeoff) => (
              <Text key={tradeoff} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                • {tradeoff}
              </Text>
            ))}
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <Link href={{ pathname: '/phones/[slug]', params: { slug: phone.slug } }} asChild>
            <Pressable style={{ flex: 1 }}>
              <AppButton fullWidth>View specs</AppButton>
            </Pressable>
          </Link>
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
              {isInTray ? '✓ In comparison' : 'Compare'}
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
            paddingVertical: theme.spacing.sm,
            opacity: pressed ? 0.95 : 1,
          }}
        >
          <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={44} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>{phone.name}</Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
              {formatCompactNaira(phone.lowest_price_ngn)}
            </Text>
          </View>
          <Text style={{ color: getMatchColor(phone.match_percentage), fontSize: 14, fontWeight: '800' }}>
            {Math.round(phone.match_percentage)}%
          </Text>
        </View>
      )}
    </Pressable>
  </Link>
)

export const AdvisorContent = () => {
  const [mode, setMode] = useState<AssistantMode>('guided')
  const [message, setMessage] = useState('')
  const agentMutation = useMutation({ mutationFn: decide })
  const assistant = useAssistant()

  const guidedStepText = useMemo(() => {
    if (!assistant.os_type || assistant.currentStep === 'results') return null
    return `Step ${assistant.getStepNumber(assistant.currentStep)}/${assistant.getTotalSteps()}`
  }, [assistant.currentStep, assistant.os_type, assistant])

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
  const isFallback = assistant.result?.recommendation_meta.recommendation_type === 'best_available'

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.canvas }}>
      <View style={{ borderBottomWidth: 1, borderBottomColor: theme.colors.stroke, padding: theme.spacing.md }}>
        <View style={{ maxWidth: 720, width: '100%', alignSelf: 'center', gap: theme.spacing.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <AppWordmark />
            <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>
              {mode === 'guided' ? guidedStepText ?? 'Guided Assistant' : 'AI Agent'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            <View style={{ flex: 1, flexDirection: 'row', padding: 4, borderRadius: theme.radii.xl, borderWidth: 1, borderColor: theme.colors.stroke, backgroundColor: theme.colors.surface }}>
              {(['guided', 'agent'] as const).map((item) => (
                <Pressable key={item} onPress={() => setMode(item)} style={{ flex: 1 }}>
                  <View style={{ minHeight: 34, borderRadius: theme.radii.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: mode === item ? theme.colors.accentBrand : 'transparent' }}>
                    <Text style={{ color: mode === item ? '#FFFFFF' : theme.colors.inkSoft, fontSize: 12, fontWeight: '700' }}>
                      {item === 'guided' ? 'Guided' : 'AI Agent'}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
            {mode === 'guided' && assistant.currentStep !== 'os' ? (
              <Pressable onPress={assistant.reset}>
                <Text style={{ color: theme.colors.inkSoft, fontSize: 12, fontWeight: '600' }}>
                  Start over
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: theme.spacing.xxl * 4 }}>
        <View style={{ maxWidth: 720, width: '100%', alignSelf: 'center', padding: theme.spacing.lg, gap: theme.spacing.lg }}>
          {mode === 'guided' ? (
            <>
              {assistant.currentStep === 'os' ? (
                <View style={{ gap: theme.spacing.md }}>
                  <SelectorCard icon="A" label="Android" description="Browse the full Android path with brand choice and broader catalog coverage." onPress={() => assistant.selectOs('android')} />
                  <SelectorCard icon="iOS" label="iPhone" description="Skip brand selection and go straight into the iPhone path." onPress={() => assistant.selectOs('ios')} />
                </View>
              ) : null}

              {assistant.currentStep === 'brand' ? (
                <View style={{ gap: theme.spacing.sm }}>
                  {ANDROID_BRANDS.map((brand) => (
                    <SelectorCard key={brand.slug} icon={brand.label.slice(0, 1)} label={brand.label} description={`Focus on ${brand.label} phones in the current Nigeria catalog.`} onPress={() => assistant.selectBrand(brand.slug)} />
                  ))}
                  <SelectorCard icon="Any" label="No preference" description="Let Decide search across brands for the strongest overall fit." onPress={() => assistant.selectBrand('any')} />
                </View>
              ) : null}

              {assistant.currentStep === 'budget' ? (
                <View style={{ gap: theme.spacing.sm }}>
                  {BUDGET_TIERS.map((tier) => (
                    <SelectorCard key={tier.label} icon={tier.range} label={tier.label} description={`${tier.range} - ${tier.description}`} onPress={() => assistant.selectBudget(tier.max)} />
                  ))}
                </View>
              ) : null}

              {assistant.currentStep === 'usage' ? (
                <View style={{ gap: theme.spacing.sm }}>
                  {USAGE_OPTIONS.map((usage) => (
                    <SelectorCard key={usage.slug} icon={usage.icon} label={usage.label} description={usage.description} onPress={() => assistant.selectUsage(usage.slug)} />
                  ))}
                </View>
              ) : null}

              {assistant.currentStep === 'priorities' ? (
                <View style={{ gap: theme.spacing.md }}>
                  {PRIORITY_OPTIONS.map((priority) => (
                    <SurfaceCard key={priority.key} style={{ gap: theme.spacing.sm }}>
                      <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '800' }}>{priority.icon}</Text>
                      <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '700' }}>{priority.label}</Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>{priority.description}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <AppButton variant="ghost" onPress={() => assistant.updatePriority(priority.key, Math.max(1, assistant.priorities[priority.key] - 1))}>-</AppButton>
                        <Text style={{ color: theme.colors.ink, fontSize: 24, fontWeight: '900' }}>{assistant.priorities[priority.key]}</Text>
                        <AppButton variant="ghost" onPress={() => assistant.updatePriority(priority.key, Math.min(10, assistant.priorities[priority.key] + 1))}>+</AppButton>
                      </View>
                    </SurfaceCard>
                  ))}
                  {assistant.error ? <Text style={{ color: theme.colors.error, fontSize: 13 }}>{assistant.error}</Text> : null}
                  <AppButton fullWidth loading={assistant.loading} onPress={() => void assistant.submitAssistant()}>Get results</AppButton>
                </View>
              ) : null}

              {assistant.currentStep === 'results' ? (
                assistant.loading ? (
                  <SurfaceCard style={{ gap: theme.spacing.sm }}>
                    <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>Finding your perfect phone...</Text>
                    <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>Scoring phones across battery, camera, performance, and build.</Text>
                  </SurfaceCard>
                ) : assistant.result?.budget_gap ? (
                  <SurfaceCard style={{ gap: theme.spacing.sm }}>
                    <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>
                      Closest viable option
                    </Text>
                    <Text style={{ color: theme.colors.ink, fontSize: 20, fontWeight: '900' }}>
                      No {assistant.result.budget_gap.brand_name} phones at this budget
                    </Text>
                    <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
                      The cheapest {assistant.result.budget_gap.brand_name} phone we found is {assistant.result.budget_gap.cheapest_phone_name} at {formatFullNaira(assistant.result.budget_gap.cheapest_price_ngn)}.
                    </Text>
                    <AppButton variant="secondary" onPress={assistant.reset}>Start over</AppButton>
                  </SurfaceCard>
                ) : assistant.result ? (
                  <View style={{ gap: theme.spacing.lg }}>
                    <View style={{ gap: theme.spacing.xs }}>
                      <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>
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
                      <InlinePill label={assistant.result.preferences.os_type === 'ios' ? 'iPhone' : 'Android'} tone="accent" />
                      <InlinePill label={`Up to ${formatFullNaira(assistant.result.preferences.budget_max)}`} tone="muted" />
                      <InlinePill label={assistant.result.preferences.usage_type} />
                    </View>

                    {topRecommendations.map((phone, index) => (
                      <RecommendationCard key={phone.slug} phone={phone} rank={index + 1} isFallback={Boolean(isFallback)} />
                    ))}

                    {otherRecommendations.length > 0 ? (
                      <SurfaceCard style={{ gap: theme.spacing.sm }}>
                        <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
                          {otherRecommendations.length} other phone{otherRecommendations.length === 1 ? '' : 's'} at your budget
                        </Text>
                        {otherRecommendations.map((phone, index) => (
                          <View key={phone.slug}>
                            {index > 0 ? <View style={{ height: 1, backgroundColor: theme.colors.stroke }} /> : null}
                            <OtherPhoneRow phone={phone} />
                          </View>
                        ))}
                      </SurfaceCard>
                    ) : null}

                    <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                      <AppButton variant="ghost" onPress={assistant.reset}>Start over</AppButton>
                      <Link href="/phones" asChild>
                        <Pressable>
                          <AppButton variant="secondary">Browse all phones</AppButton>
                        </Pressable>
                      </Link>
                    </View>
                  </View>
                ) : (
                  <SurfaceCard>
                    <Text style={{ color: theme.colors.inkSoft, fontSize: 14 }}>No results yet.</Text>
                  </SurfaceCard>
                )
              ) : null}

              {mode === 'guided' && assistant.currentStep !== 'os' && assistant.currentStep !== 'results' ? (
                <View style={{ paddingTop: theme.spacing.lg, borderTopWidth: 1, borderTopColor: theme.colors.stroke }}>
                  <AppButton variant="ghost" onPress={assistant.goBack}>Back</AppButton>
                </View>
              ) : null}
            </>
          ) : (
            <View style={{ gap: theme.spacing.lg }}>
              <View style={{ alignItems: 'center', gap: theme.spacing.xs }}>
                <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }}>AI assistant</Text>
                <Text style={{ color: theme.colors.ink, fontSize: 30, fontWeight: '900' }}>Ask naturally</Text>
                <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22, textAlign: 'center' }}>
                  Try things like "best Samsung phone under 500k", "analyze Redmi Note 13", or "compare Samsung A34 vs Redmi Note 13".
                </Text>
              </View>

              <SurfaceCard style={{ gap: theme.spacing.md }}>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  placeholder="Ask Decide anything about phones..."
                  placeholderTextColor={theme.colors.inkMuted}
                  style={{ minHeight: 120, textAlignVertical: 'top', borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.stroke, backgroundColor: theme.colors.canvas, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, color: theme.colors.ink, fontSize: 15, lineHeight: 22 }}
                />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm }}>
                  <AppButton variant="ghost" onPress={() => { setMessage(''); agentMutation.reset() }}>Clear</AppButton>
                  <AppButton loading={agentMutation.isPending} disabled={message.trim().length === 0} onPress={() => agentMutation.mutate({ message })}>Ask assistant</AppButton>
                </View>
                {agentMutation.isError ? <Text style={{ color: theme.colors.error, fontSize: 13 }}>{(agentMutation.error as Error).message}</Text> : null}
              </SurfaceCard>

              {ambiguousResponse ? (
                <SurfaceCard style={{ gap: theme.spacing.sm }}>
                  <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '800' }}>Multiple close matches found</Text>
                  <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
                    I found multiple possible matches for "{ambiguousResponse.query}". Choose one to continue.
                  </Text>
                  {ambiguousResponse.candidates.map((candidate) => (
                    <SelectorCard key={candidate.slug} label={candidate.name} description={candidate.brand_name} onPress={() => { setMessage(candidate.name); agentMutation.mutate({ message: candidate.name }) }} />
                  ))}
                </SurfaceCard>
              ) : null}

              {agentPresentation ? (
                <View style={{ gap: theme.spacing.md }}>
                  <SurfaceCard style={{ gap: theme.spacing.sm }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm }}>
                      <View style={{ flex: 1, gap: theme.spacing.xs }}>
                        <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' }}>{agentPresentation.mode}</Text>
                        <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '800' }}>{agentPresentation.title}</Text>
                        <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>{agentPresentation.summary}</Text>
                      </View>
                      {agentPresentation.verdict ? (
                        <InlinePill
                          label={agentPresentation.verdict.headline}
                          tone={agentPresentation.verdict.tone === 'positive' ? 'accent' : 'muted'}
                        />
                      ) : null}
                    </View>
                    {agentPresentation.breakdown ? <Text style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>{agentPresentation.breakdown}</Text> : null}
                  </SurfaceCard>

                  {agentPresentation.primary_phone ? (
                    <SurfaceCard style={{ gap: theme.spacing.sm }}>
                      <SectionEyebrow>Primary result</SectionEyebrow>
                      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                        <PhoneThumbnail imageUrl={agentPresentation.primary_phone.image_url} name={agentPresentation.primary_phone.name} size={60} />
                        <View style={{ flex: 1, gap: 4 }}>
                          <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>{agentPresentation.primary_phone.name}</Text>
                          <Text style={{ color: theme.colors.inkSoft, fontSize: 14 }}>{formatCompactNaira(agentPresentation.primary_phone.price_ngn)}</Text>
                          {agentPresentation.primary_phone.reason ? <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>{agentPresentation.primary_phone.reason}</Text> : null}
                        </View>
                        <View style={{ alignItems: 'flex-end', gap: 4 }}>
                          {agentPresentation.primary_phone.tag ? <InlinePill label={agentPresentation.primary_phone.tag} tone="accent" /> : null}
                          {typeof agentPresentation.primary_phone.match_percentage === 'number' ? (
                            <Text style={{ color: getMatchColor(agentPresentation.primary_phone.match_percentage), fontSize: 13, fontWeight: '800' }}>
                              {Math.round(agentPresentation.primary_phone.match_percentage)}%
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    </SurfaceCard>
                  ) : null}

                  {agentPresentation.budget ? (
                    <SurfaceCard style={{ gap: theme.spacing.xs }}>
                      <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>Budget check</Text>
                      <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>{agentPresentation.budget.message}</Text>
                    </SurfaceCard>
                  ) : null}

                  {agentPresentation.reasons.length > 0 ? (
                    <SurfaceCard style={{ gap: theme.spacing.xs }}>
                      <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '700' }}>Strengths</Text>
                      {agentPresentation.reasons.map((reason) => <Text key={reason} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>• {reason}</Text>)}
                    </SurfaceCard>
                  ) : null}

                  {agentPresentation.tradeoffs.length > 0 ? (
                    <SurfaceCard style={{ gap: theme.spacing.xs }}>
                      <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '700' }}>Tradeoffs</Text>
                      {agentPresentation.tradeoffs.map((tradeoff) => <Text key={tradeoff} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>• {tradeoff}</Text>)}
                    </SurfaceCard>
                  ) : null}

                  {agentPresentation.alternatives.length > 0 ? (
                    <SurfaceCard style={{ gap: theme.spacing.sm }}>
                      <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>Alternatives</Text>
                      {agentPresentation.alternatives.map((phone) => (
                        <View key={phone.slug} style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
                          <PhoneThumbnail imageUrl={phone.image_url} name={phone.name} size={48} />
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '700' }}>{phone.name}</Text>
                            <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>{formatCompactNaira(phone.price_ngn)}</Text>
                          </View>
                          {typeof phone.match_percentage === 'number' ? (
                            <Text style={{ color: getMatchColor(phone.match_percentage), fontSize: 13, fontWeight: '800' }}>
                              {Math.round(phone.match_percentage)}%
                            </Text>
                          ) : null}
                        </View>
                      ))}
                    </SurfaceCard>
                  ) : null}

                  {agentPresentation.comparison_rows && agentPresentation.comparison_rows.length > 0 ? (
                    <SurfaceCard style={{ gap: theme.spacing.sm }}>
                      <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>Comparison details</Text>
                      {agentPresentation.comparison_rows.map((row) => (
                        <View
                          key={row.label}
                          style={{
                            gap: 4,
                            paddingTop: theme.spacing.sm,
                            borderTopWidth: 1,
                            borderTopColor: theme.colors.stroke,
                          }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm }}>
                            <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>{row.label}</Text>
                            {row.winner ? (
                              <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '700' }}>
                                {row.winner === 'a' ? 'Phone A' : row.winner === 'b' ? 'Phone B' : 'Tie'}
                              </Text>
                            ) : null}
                          </View>
                          <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>A: {String(row.phone_a_value)}</Text>
                          <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>B: {String(row.phone_b_value)}</Text>
                        </View>
                      ))}
                    </SurfaceCard>
                  ) : null}

                  <AgentActionList actions={agentPresentation.actions} />
                </View>
              ) : null}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
