import { useState } from 'react'
import { Modal, Platform, Pressable, Text, TextInput, View } from 'react-native'
import { useMutation } from '@tanstack/react-query'
import { usePathname } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { FeedbackCategory, submitFeedback } from '@/api/feedback'
import { AppButton } from '@/components/ui/AppButton'
import { theme } from '@/constants/theme'
import { useAuthStore } from '@/store/auth-store'

const CATEGORIES: Array<{ value: FeedbackCategory; label: string }> = [
  { value: 'general', label: 'General' },
  { value: 'wrong_price', label: 'Wrong price' },
  { value: 'bad_recommendation', label: 'Bad recommendation' },
  { value: 'missing_phone', label: 'Missing phone' },
  { value: 'app_issue', label: 'App issue' },
  { value: 'payment_alert_pro', label: 'Payment / Alert Pro' },
  { value: 'other', label: 'Other' },
]

export const FeedbackSheet = ({
  visible,
  onClose,
}: {
  visible: boolean
  onClose: () => void
}) => {
  const insets = useSafeAreaInsets()
  const pathname = usePathname()
  const user = useAuthStore((state) => state.user)
  const [category, setCategory] = useState<FeedbackCategory>('general')
  const [message, setMessage] = useState('')
  const [contact, setContact] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: submitFeedback,
    onSuccess: () => {
      setNotice('Thank you. Your feedback has been sent.')
      setError(null)
      setMessage('')
      setContact('')
      setCategory('general')
    },
    onError: (err) => {
      setNotice(null)
      setError(err instanceof Error ? err.message : 'Could not send feedback.')
    },
  })

  const handleSubmit = () => {
    setError(null)
    setNotice(null)

    if (message.trim().length < 10) {
      setError('Please write at least 10 characters.')
      return
    }

    mutation.mutate({
      category,
      message: message.trim(),
      contact: contact.trim() || null,
      user_email: user?.email ?? null,
      page_url: pathname,
      source: 'mobile',
      metadata: {
        platform: Platform.OS,
      },
    })
  }

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.55)' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: theme.colors.canvas,
            borderTopLeftRadius: theme.radii.xl,
            borderTopRightRadius: theme.radii.xl,
            borderWidth: 1,
            borderColor: theme.colors.stroke,
            padding: theme.spacing.lg,
            paddingBottom: Math.max(theme.spacing.lg, insets.bottom + theme.spacing.md),
            gap: theme.spacing.md,
          }}
        >
          <View style={{ gap: 4 }}>
            <Text style={{ color: theme.colors.accentBrand, fontSize: 12, fontWeight: '900', letterSpacing: 1.4, textTransform: 'uppercase' }}>
              Decide feedback
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 22, fontWeight: '900' }}>
              Tell us what to improve
            </Text>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              Send anonymously, or leave contact if you want a reply.
            </Text>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
            {CATEGORIES.map((item) => {
              const active = category === item.value
              return (
                <Pressable key={item.value} onPress={() => setCategory(item.value)}>
                  <Text
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderRadius: theme.radii.pill,
                      borderWidth: 1,
                      borderColor: active ? theme.colors.accentBrand : theme.colors.stroke,
                      backgroundColor: active ? theme.colors.accentSubtle : theme.colors.surface,
                      color: active ? theme.colors.accentBrand : theme.colors.inkSoft,
                      fontSize: 12,
                      fontWeight: '800',
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>

          <TextInput
            multiline
            value={message}
            onChangeText={setMessage}
            placeholder="What felt wrong, confusing, missing, or useful?"
            placeholderTextColor={theme.colors.inkMuted}
            style={{
              minHeight: 112,
              borderRadius: theme.radii.lg,
              borderWidth: 1,
              borderColor: theme.colors.stroke,
              backgroundColor: theme.colors.surface,
              padding: theme.spacing.md,
              color: theme.colors.ink,
              fontSize: 14,
              textAlignVertical: 'top',
            }}
          />

          <TextInput
            value={contact}
            onChangeText={setContact}
            placeholder="Contact, optional"
            placeholderTextColor={theme.colors.inkMuted}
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

          {error ? (
            <Text style={{ color: theme.colors.error, fontSize: 13, fontWeight: '800' }}>{error}</Text>
          ) : null}
          {notice ? (
            <Text style={{ color: theme.colors.success, fontSize: 13, fontWeight: '800' }}>{notice}</Text>
          ) : null}

          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            <View style={{ flex: 1 }}>
              <AppButton fullWidth variant="ghost" onPress={onClose}>
                Close
              </AppButton>
            </View>
            <View style={{ flex: 1 }}>
              <AppButton fullWidth loading={mutation.isPending} onPress={handleSubmit}>
                Send feedback
              </AppButton>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  )
}
