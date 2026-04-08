import { CompareParityContent } from '@/features/compare/components/CompareParityContent'

export const CompareScreen = () => <CompareParityContent />

/* const inputStyle = {
  paddingHorizontal: theme.spacing.md,
  paddingVertical: 14,
  borderRadius: theme.radii.card,
  backgroundColor: theme.colors.surface,
  borderWidth: 1,
  borderColor: theme.colors.stroke,
  color: theme.colors.ink,
  fontSize: 16,
} as const

const buttonStyle = {
  padding: theme.spacing.md,
  borderRadius: theme.radii.card,
  backgroundColor: theme.colors.accentDeep,
} as const

const buttonTextStyle = {
  color: '#FFFFFF',
  fontWeight: '700',
  textAlign: 'center',
} as const

const LegacyCompareScreen = () => {
  const [phoneA, setPhoneA] = useState('Samsung Galaxy S23 Ultra')
  const [phoneB, setPhoneB] = useState('OnePlus 15R')

  const compareMutation = useMutation({
    mutationFn: decide,
  })

  return (
    <AppScreen
      title="Compare"
      subtitle="This route will become the exact native version of Decide’s compare flow. For now, it keeps the same natural-language backend entry while the compare tray and structured comparison UI are rebuilt."
    >
      <View style={{ gap: theme.spacing.md }}>
        <TextInput
          value={phoneA}
          onChangeText={setPhoneA}
          placeholder="First phone"
          placeholderTextColor={theme.colors.inkSoft}
          style={inputStyle}
        />
        <TextInput
          value={phoneB}
          onChangeText={setPhoneB}
          placeholder="Second phone"
          placeholderTextColor={theme.colors.inkSoft}
          style={inputStyle}
        />
        <Pressable
          onPress={() => compareMutation.mutate({ message: `${phoneA} vs ${phoneB}` })}
          style={buttonStyle}
        >
          <Text style={buttonTextStyle}>
            {compareMutation.isPending ? 'Comparing...' : 'Compare phones'}
          </Text>
        </Pressable>
      </View>

      {compareMutation.isError ? (
        <Text style={{ color: theme.colors.warning }}>
          {(compareMutation.error as Error).message}
        </Text>
      ) : null}

      {compareMutation.data?.presentation ? (
        <View
          style={{
            padding: theme.spacing.lg,
            borderRadius: theme.radii.card,
            backgroundColor: theme.colors.surface,
            borderWidth: 1,
            borderColor: theme.colors.stroke,
            gap: theme.spacing.sm,
          }}
        >
          <Text style={{ fontSize: 24, fontWeight: '700', color: theme.colors.ink }}>
            {compareMutation.data.presentation.title}
          </Text>
          <Text style={{ color: theme.colors.inkSoft, lineHeight: 22 }}>
            {compareMutation.data.presentation.summary}
          </Text>
        </View>
      ) : null}
    </AppScreen>
  )
} */
