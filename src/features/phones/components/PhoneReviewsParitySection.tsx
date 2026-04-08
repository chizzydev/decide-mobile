import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native'

import {
  createMyReview,
  deleteMyReview,
  flagPhoneReview,
  getMyReviews,
  getPhoneReviews,
  myReviewsQueryKey,
} from '@/api/reviews'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { AppButton } from '@/components/ui/AppButton'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { getMobileCapabilityCopy } from '@/config/mobileCapabilities'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'

const StarRating = ({ rating }: { rating: number }) => {
  const rounded = Math.round(rating)

  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Text
          key={index}
          style={{
            color: index < rounded ? '#F59E0B' : theme.colors.strokeStrong,
            fontSize: 13,
            lineHeight: 16,
          }}
        >
          {'\u2605'}
        </Text>
      ))}
    </View>
  )
}

const formatReviewDate = (value: string) =>
  new Date(value).toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

const InteractiveStarRating = ({
  rating,
  onChange,
}: {
  rating: number
  onChange: (value: number) => void
}) => (
  <View style={{ flexDirection: 'row', gap: 6 }}>
    {Array.from({ length: 5 }).map((_, index) => {
      const value = index + 1
      const active = value <= rating

      return (
        <Pressable key={value} onPress={() => onChange(value)}>
          <Text
            style={{
              color: active ? '#F59E0B' : theme.colors.strokeStrong,
              fontSize: 24,
              lineHeight: 28,
            }}
          >
            {'\u2605'}
          </Text>
        </Pressable>
      )
    })}
  </View>
)

const ReviewTextField = ({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  minHeight = 48,
  helperText,
}: {
  label: string
  value: string
  onChangeText: (value: string) => void
  placeholder: string
  multiline?: boolean
  minHeight?: number
  helperText?: string
}) => (
  <View style={{ gap: theme.spacing.xs }}>
    <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
      {label}
    </Text>
    <TextInput
      multiline={multiline}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.inkMuted}
      value={value}
      onChangeText={onChangeText}
      textAlignVertical={multiline ? 'top' : 'center'}
      style={{
        minHeight,
        borderRadius: theme.radii.lg,
        borderWidth: 1,
        borderColor: theme.colors.stroke,
        backgroundColor: theme.colors.surface,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: multiline ? theme.spacing.sm : theme.spacing.md,
        color: theme.colors.ink,
        fontSize: 14,
      }}
    />
    {helperText ? (
      <Text style={{ color: theme.colors.inkMuted, fontSize: 11 }}>
        {helperText}
      </Text>
    ) : null}
  </View>
)

export const PhoneReviewsParitySection = ({
  phoneId,
  phoneName,
  phoneSlug,
}: {
  phoneId: number
  phoneName: string
  phoneSlug: string
}) => {
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const { width } = useWindowDimensions()
  const [flagged, setFlagged] = useState<Set<string>>(new Set())
  const [rating, setRating] = useState(0)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [pros, setPros] = useState('')
  const [cons, setCons] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<{
    title: string
    message: string
  } | null>(null)
  const isSignedIn = Boolean(user?.id)
  const stackReviewColumns = width < 390
  const reviewCapability = getMobileCapabilityCopy('review_write', isSignedIn)
  const phoneReviewsQueryKey = ['phone-reviews', phoneId] as const
  const myReviewsKey = myReviewsQueryKey(user?.id)

  const reviewsQuery = useQuery({
    queryKey: phoneReviewsQueryKey,
    queryFn: () => getPhoneReviews(phoneId),
  })

  const myReviewsQuery = useQuery({
    queryKey: myReviewsKey,
    queryFn: getMyReviews,
    enabled: Boolean(user?.id),
  })

  const flagMutation = useMutation({
    mutationFn: flagPhoneReview,
    onMutate: () => {
      setFormError(null)
      setActionNotice(null)
    },
    onSuccess: (_, reviewId) => {
      setFlagged((previous) => new Set(previous).add(reviewId))
      setActionNotice({
        title: 'Review reported',
        message: 'Thanks. Decide will review this report against the moderation rules.',
      })
    },
    onError: (error) => {
      setFormError((error as Error).message)
    },
  })

  const createMutation = useMutation({
    mutationFn: createMyReview,
    onSuccess: async () => {
      setFormError(null)
      setActionNotice(
        {
          title: 'Review submitted',
          message:
            'Your review was submitted successfully. If moderation is enabled, it may take a moment to appear in the public list.',
        }
      )
      setRating(0)
      setTitle('')
      setComment('')
      setPros('')
      setCons('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: phoneReviewsQueryKey }),
        queryClient.invalidateQueries({ queryKey: myReviewsKey }),
      ])
    },
    onError: (error) => {
      setFormError((error as Error).message)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteMyReview,
    onMutate: async (reviewId: string) => {
      setFormError(null)
      setActionNotice(null)
      await Promise.all([
        queryClient.cancelQueries({ queryKey: phoneReviewsQueryKey }),
        queryClient.cancelQueries({ queryKey: myReviewsKey }),
      ])

      const previousPhoneReviews = queryClient.getQueryData<{
        reviews: Array<{
          id: string
        }>
        average: number
        count: number
      }>(phoneReviewsQueryKey)
      const previousMyReviews = queryClient.getQueryData<
        Array<{
          id: string
          phone_id: number
        }>
      >(myReviewsKey)

      if (previousMyReviews) {
        queryClient.setQueryData(
          myReviewsKey,
          previousMyReviews.filter((review) => review.id !== reviewId)
        )
      }

      if (previousPhoneReviews) {
        const filteredReviews = previousPhoneReviews.reviews.filter((review) => review.id !== reviewId)
        queryClient.setQueryData(phoneReviewsQueryKey, {
          ...previousPhoneReviews,
          reviews: filteredReviews,
          count: filteredReviews.length,
        })
      }

      return {
        previousMyReviews,
        previousPhoneReviews,
      }
    },
    onSuccess: async () => {
      setFormError(null)
      setActionNotice({
        title: 'Review removed',
        message: 'Your review was removed from your account.',
      })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: phoneReviewsQueryKey }),
        queryClient.invalidateQueries({ queryKey: myReviewsKey }),
      ])
    },
    onError: (error, _reviewId, context) => {
      if (context?.previousPhoneReviews) {
        queryClient.setQueryData(phoneReviewsQueryKey, context.previousPhoneReviews)
      }
      if (context?.previousMyReviews) {
        queryClient.setQueryData(myReviewsKey, context.previousMyReviews)
      }
      setFormError((error as Error).message)
    },
  })

  const currentUserReview = useMemo(
    () => (myReviewsQuery.data ?? []).find((review) => review.phone_id === phoneId) ?? null,
    [myReviewsQuery.data, phoneId]
  )

  useEffect(() => {
    if (
      !currentUserReview ||
      !formError ||
      deleteMutation.isPending ||
      flagMutation.isPending ||
      !myReviewsQuery.isSuccess ||
      !reviewsQuery.isSuccess
    ) {
      return
    }

    setFormError(null)
  }, [
    currentUserReview,
    formError,
    deleteMutation.isPending,
    flagMutation.isPending,
    myReviewsQuery.isSuccess,
    reviewsQuery.isSuccess,
  ])

  const publicReviews = useMemo(() => {
    const reviews = reviewsQuery.data?.reviews ?? []

    if (!currentUserReview) return reviews
    return reviews.filter((review) => review.id !== currentUserReview.id)
  }, [currentUserReview, reviewsQuery.data?.reviews])

  const submitReview = () => {
    setFormError(null)
    setActionNotice(null)

    if (!isSignedIn) {
      setFormError('Sign in before submitting a review.')
      return
    }

    if (rating === 0) {
      setFormError('Please choose a star rating before submitting.')
      return
    }

    if (comment.trim().length < 20) {
      setFormError('Review must be at least 20 characters.')
      return
    }

    createMutation.mutate({
      phone_id: phoneId,
      rating,
      title: title.trim() || undefined,
      comment: comment.trim(),
      pros: pros.trim() || undefined,
      cons: cons.trim() || undefined,
    })
  }

  const currentReviewStatus =
    currentUserReview?.status === 'rejected'
      ? 'Rejected'
      : currentUserReview?.status === 'pending'
        ? 'Pending review'
        : currentUserReview?.status === 'approved'
          ? 'Approved'
          : null

  return (
    <View style={{ gap: theme.spacing.md }}>
      <View style={{ gap: 4 }}>
        <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
          User Reviews
        </Text>
        {reviewsQuery.data && reviewsQuery.data.count > 0 ? (
          <SurfaceCard
            style={{
              gap: theme.spacing.xs,
              borderColor: theme.colors.stroke,
              backgroundColor: theme.colors.surface,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
              <StarRating rating={reviewsQuery.data.average} />
              <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '800' }}>
                {reviewsQuery.data.average.toFixed(1)}
              </Text>
              <Text style={{ color: theme.colors.inkMuted, fontSize: 13 }}>
                from {reviewsQuery.data.count} {reviewsQuery.data.count === 1 ? 'review' : 'reviews'}
              </Text>
            </View>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              Real owner feedback helps you sanity-check Decide scores against daily use.
            </Text>
          </SurfaceCard>
        ) : (
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            {reviewCapability.message}
          </Text>
        )}
      </View>

      <SurfaceCard style={{ gap: theme.spacing.xs }}>
        <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
          {reviewCapability.title}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          {reviewCapability.message}
        </Text>
      </SurfaceCard>

      {!isSignedIn ? (
        <SurfaceCard style={{ gap: theme.spacing.md, backgroundColor: theme.colors.accentSubtle }}>
          <View style={{ gap: 4 }}>
            <Text
              style={{
                color: theme.colors.accentBrand,
                fontSize: 12,
                fontWeight: '800',
                letterSpacing: 0.4,
                textTransform: 'uppercase',
              }}
            >
              {reviewCapability.eyebrow}
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
              Share your experience with the {phoneName}
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              Sign in before writing so Decide can tie your review to the right account and keep one owner review per phone.
            </Text>
          </View>
          <View
            style={{
              flexDirection: stackReviewColumns ? 'column' : 'row',
              gap: theme.spacing.sm,
            }}
          >
            <View style={{ flex: 1 }}>
              <AppButton
                fullWidth
                variant="secondary"
                onPress={() =>
                  router.push(`/login?redirectTo=${encodeURIComponent(`/phones/${phoneSlug}`)}`)
                }
              >
                Sign in to review
              </AppButton>
            </View>
            <View style={{ flex: 1 }}>
              <AppButton
                fullWidth
                onPress={() =>
                  router.push(`/register?redirectTo=${encodeURIComponent(`/phones/${phoneSlug}`)}`)
                }
              >
                Create account
              </AppButton>
            </View>
          </View>
        </SurfaceCard>
      ) : myReviewsQuery.isLoading ? (
        <LoadingState
          align="start"
          title="Checking your review..."
          message="Looking up whether you already reviewed this phone from your Decide account."
        />
      ) : myReviewsQuery.isError ? (
        <ErrorState
          align="start"
          title="Could not load your review status"
          message={(myReviewsQuery.error as Error).message}
          actions={[
            {
              label: 'Try again',
              onPress: () => void myReviewsQuery.refetch(),
            },
          ]}
        />
      ) : currentUserReview ? (
        <SurfaceCard style={{ gap: theme.spacing.sm }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: theme.spacing.sm,
            }}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
                Your review
              </Text>
              {currentReviewStatus ? (
                <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '700' }}>
                  {currentReviewStatus}
                </Text>
              ) : null}
              <StarRating rating={currentUserReview.rating} />
            </View>
            <AppButton
              variant="ghost"
              disabled={deleteMutation.isPending}
              onPress={() => {
                setFormError(null)
                setActionNotice(null)
                deleteMutation.mutate(currentUserReview.id)
              }}
            >
              {deleteMutation.isPending ? 'Removing...' : 'Remove'}
            </AppButton>
          </View>

          {formError ? (
            <SurfaceCard
              style={{
                gap: theme.spacing.xs,
                borderColor: 'rgba(239, 68, 68, 0.18)',
                backgroundColor: theme.colors.errorSubtle,
              }}
            >
              <Text style={{ color: theme.colors.error, fontSize: 13, fontWeight: '800' }}>
                Review action failed
              </Text>
              <Text style={{ color: theme.colors.error, fontSize: 13, lineHeight: 20 }}>
                {formError}
              </Text>
            </SurfaceCard>
          ) : null}

          {actionNotice ? (
            <SurfaceCard
              style={{
                gap: theme.spacing.xs,
                borderColor: 'rgba(20, 184, 166, 0.18)',
                backgroundColor: theme.colors.accentSubtle,
              }}
            >
              <Text style={{ color: theme.colors.accentBrand, fontSize: 13, fontWeight: '800' }}>
                {actionNotice.title}
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                {actionNotice.message}
              </Text>
            </SurfaceCard>
          ) : null}

          {currentUserReview.title ? (
            <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '800' }}>
              {currentUserReview.title}
            </Text>
          ) : null}

          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            {currentUserReview.comment}
          </Text>

          {(currentUserReview.pros || currentUserReview.cons) ? (
            <View
              style={{
                flexDirection: stackReviewColumns ? 'column' : 'row',
                gap: theme.spacing.md,
              }}
            >
              {currentUserReview.pros ? (
                <View style={{ flex: 1, gap: 4 }}>
                  <Text
                    style={{
                      color: theme.colors.success,
                      fontSize: 12,
                      fontWeight: '800',
                      textTransform: 'uppercase',
                    }}
                  >
                    Pros
                  </Text>
                  <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                    {currentUserReview.pros}
                  </Text>
                </View>
              ) : null}
              {currentUserReview.cons ? (
                <View style={{ flex: 1, gap: 4 }}>
                  <Text
                    style={{
                      color: theme.colors.error,
                      fontSize: 12,
                      fontWeight: '800',
                      textTransform: 'uppercase',
                    }}
                  >
                    Cons
                  </Text>
                  <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                    {currentUserReview.cons}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </SurfaceCard>
      ) : (
        <SurfaceCard style={{ gap: theme.spacing.md }}>
          <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
            Write a review for {phoneName}
          </Text>

          <View style={{ gap: theme.spacing.xs }}>
            <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
              Your rating
            </Text>
            <InteractiveStarRating rating={rating} onChange={setRating} />
          </View>

          <ReviewTextField
            label="Title"
            value={title}
            onChangeText={setTitle}
            placeholder="Great battery life, but the camera could be better"
            helperText="Optional, up to 100 characters."
          />

          <ReviewTextField
            label="Review"
            value={comment}
            onChangeText={setComment}
            placeholder="Share your real experience with this phone. What has daily use been like, and would you recommend it?"
            multiline
            minHeight={116}
            helperText={`${comment.trim().length}/2000 characters. Minimum 20 characters.`}
          />

          <View
            style={{
              flexDirection: stackReviewColumns ? 'column' : 'row',
              gap: theme.spacing.md,
            }}
          >
            <View style={{ flex: 1 }}>
              <ReviewTextField
                label="Pros"
                value={pros}
                onChangeText={setPros}
                placeholder="What do you love about it?"
                multiline
                minHeight={96}
                helperText="Optional."
              />
            </View>
            <View style={{ flex: 1 }}>
              <ReviewTextField
                label="Cons"
                value={cons}
                onChangeText={setCons}
                placeholder="What could be improved?"
                multiline
                minHeight={96}
                helperText="Optional."
              />
            </View>
          </View>

          {formError ? (
            <Text style={{ color: theme.colors.error, fontSize: 13, lineHeight: 20 }}>
              {formError}
            </Text>
          ) : null}

          {actionNotice ? (
            <SurfaceCard
              style={{
                gap: theme.spacing.xs,
                borderColor: 'rgba(20, 184, 166, 0.18)',
                backgroundColor: theme.colors.accentSubtle,
              }}
            >
              <Text style={{ color: theme.colors.accentBrand, fontSize: 13, fontWeight: '800' }}>
                {actionNotice.title}
              </Text>
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                {actionNotice.message}
              </Text>
            </SurfaceCard>
          ) : null}

          <AppButton
            fullWidth
            loading={createMutation.isPending}
            disabled={createMutation.isPending}
            onPress={submitReview}
          >
            {createMutation.isPending ? 'Submitting...' : 'Submit review'}
          </AppButton>
        </SurfaceCard>
      )}

      {reviewsQuery.isLoading ? (
        <LoadingState
          align="start"
          title="Loading reviews..."
          message="Pulling the latest approved reviews for this phone."
        />
      ) : reviewsQuery.isError ? (
        <ErrorState
          align="start"
          title="Could not load reviews"
          message={(reviewsQuery.error as Error).message}
          actions={[
            {
              label: 'Try again',
              onPress: () => void reviewsQuery.refetch(),
            },
          ]}
        />
      ) : publicReviews.length > 0 ? (
        <View style={{ gap: theme.spacing.md }}>
          {publicReviews.map((review) => {
            const isFlagged = flagged.has(review.id)
            const isFlagging = flagMutation.isPending && flagMutation.variables === review.id

            return (
              <SurfaceCard key={review.id} style={{ gap: theme.spacing.sm }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: theme.spacing.sm,
                  }}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
                      <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
                        {review.user_display_name ?? 'Anonymous'}
                      </Text>
                      <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>
                        {formatReviewDate(review.created_at)}
                      </Text>
                    </View>
                    <StarRating rating={review.rating} />
                  </View>

                  {!isFlagged ? (
                    <Pressable onPress={() => flagMutation.mutate(review.id)} disabled={isFlagging}>
                      <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>
                        {isFlagging ? 'Reporting...' : 'Report'}
                      </Text>
                    </Pressable>
                  ) : (
                    <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>
                      Reported
                    </Text>
                  )}
                </View>

                {review.title ? (
                  <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '800' }}>
                    {review.title}
                  </Text>
                ) : null}

                <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                  {review.comment}
                </Text>

                {(review.pros || review.cons) ? (
                  <View
                    style={{
                      flexDirection: stackReviewColumns ? 'column' : 'row',
                      gap: theme.spacing.md,
                    }}
                  >
                    {review.pros ? (
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text
                          style={{
                            color: theme.colors.success,
                            fontSize: 12,
                            fontWeight: '800',
                            textTransform: 'uppercase',
                          }}
                        >
                          Pros
                        </Text>
                        <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                          {review.pros}
                        </Text>
                      </View>
                    ) : null}
                    {review.cons ? (
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text
                          style={{
                            color: theme.colors.error,
                            fontSize: 12,
                            fontWeight: '800',
                            textTransform: 'uppercase',
                          }}
                        >
                          Cons
                        </Text>
                        <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                          {review.cons}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </SurfaceCard>
            )
          })}
        </View>
      ) : (
        <EmptyState
          align="start"
          eyebrow={reviewCapability.eyebrow}
          title="No one has reviewed this phone yet"
          message={
            currentUserReview
              ? 'No other approved reviews are visible yet. Your own review is still shown above for reference.'
              : reviewCapability.message
          }
        />
      )}
    </View>
  )
}
