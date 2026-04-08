import { ReactNode, useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { theme } from '@/constants/theme'

interface MustCheckPanelProps {
  osType: 'ios' | 'android'
  brandName: string
  phoneName?: string
}

type CheckTone = 'safe' | 'caution' | 'danger'

interface CheckItemData {
  step?: string | number
  text: string
  warning?: boolean
}

interface TermRowData {
  term: string
  verdict: string
  tone: CheckTone
}

const toneStyles: Record<CheckTone, { dot: string; background: string; border: string; text: string }> = {
  safe: {
    dot: '#10B981',
    background: '#ECFDF5',
    border: '#BBF7D0',
    text: '#15803D',
  },
  caution: {
    dot: '#F59E0B',
    background: '#FFFBEB',
    border: '#FDE68A',
    text: '#B45309',
  },
  danger: {
    dot: '#EF4444',
    background: '#FEF2F2',
    border: '#FECACA',
    text: '#B91C1C',
  },
}

const SectionTitle = ({ children }: { children: string }) => (
  <Text
    style={{
      color: theme.colors.ink,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    }}
  >
    {children}
  </Text>
)

const ChecklistItem = ({ step, text, warning = false }: CheckItemData) => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.xs }}>
    <Text
      style={{
        width: 22,
        color: warning ? theme.colors.warning : theme.colors.inkMuted,
        fontSize: 12,
        fontWeight: '800',
      }}
    >
      {step ? `${step}.` : '-'}
    </Text>
    <Text
      style={{
        flex: 1,
        color: warning ? theme.colors.warning : theme.colors.inkSoft,
        fontSize: 12,
        lineHeight: 18,
      }}
    >
      {text}
    </Text>
  </View>
)

const TermRow = ({ term, verdict, tone }: TermRowData) => {
  const styles = toneStyles[tone]

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: theme.spacing.xs,
        paddingVertical: theme.spacing.xs,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.surfaceHigh,
      }}
    >
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: theme.radii.pill,
          marginTop: 6,
          backgroundColor: styles.dot,
        }}
      />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: theme.colors.ink, fontSize: 12, fontWeight: '700', lineHeight: 18 }}>
          {term}
        </Text>
        <Text
          style={{
            alignSelf: 'flex-start',
            color: styles.text,
            fontSize: 11,
            fontWeight: '700',
            paddingHorizontal: theme.spacing.xs,
            paddingVertical: 4,
            borderRadius: theme.radii.md,
            borderWidth: 1,
            borderColor: styles.border,
            backgroundColor: styles.background,
          }}
        >
          {verdict}
        </Text>
      </View>
    </View>
  )
}

const Section = ({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) => (
  <View style={{ gap: theme.spacing.xs }}>
    <SectionTitle>{title}</SectionTitle>
    <View style={{ gap: theme.spacing.xs }}>{children}</View>
  </View>
)

const buildIphoneTerms = (isEsimEra: boolean): TermRowData[] => [
  { term: 'Brand new non-active', verdict: 'Safe - best option', tone: 'safe' },
  { term: 'Brand new active', verdict: 'Safe - slightly lower resale value', tone: 'safe' },
  { term: 'UK used', verdict: 'Risky - verify thoroughly', tone: 'caution' },
  { term: 'US used', verdict: 'Risky - check eSIM situation first', tone: 'caution' },
  {
    term: 'LL/A (US variant)',
    verdict: isEsimEra ? 'eSIM only - physical SIM means conversion' : 'Check eSIM situation first',
    tone: isEsimEra ? 'danger' : 'caution',
  },
  { term: 'HK/A (Hong Kong)', verdict: 'Dual physical SIM - generally safe', tone: 'safe' },
  { term: 'CH/A (China)', verdict: 'Cheaper, but lower resale and no eSIM', tone: 'caution' },
  { term: 'ZA/A (South Africa)', verdict: 'Dual SIM and good for Nigeria', tone: 'safe' },
  { term: 'TRA/A (Middle East)', verdict: 'Check carrier lock first', tone: 'caution' },
  { term: 'Refurbished', verdict: 'Not always bad, but must be disclosed clearly', tone: 'caution' },
  { term: 'Converted', verdict: 'Walk away', tone: 'danger' },
  { term: 'Locked', verdict: 'Walk away unless carrier status is proven', tone: 'danger' },
]

const buildIphoneChecks = (
  isMagSafeEra: boolean
): CheckItemData[] => {
  const items: CheckItemData[] = [
    {
      step: 1,
      text: 'Dial *#06#, write down the IMEI, and match it to the box and SIM tray sticker.',
    },
    {
      step: 2,
      text: 'Check the serial on Apple coverage lookup to verify activation date and warranty status.',
    },
    {
      step: 3,
      text: 'Open Settings > General > About and confirm the model code matches the market variant you expect.',
    },
  ]

  if (isMagSafeEra) {
    items.push({
      step: 4,
      text: 'Test MagSafe with a magnet. Weak or missing hold can mean the battery or back glass has been tampered with.',
    })
  }

  items.push({
    step: isMagSafeEra ? 5 : 4,
    text: "Have the seller factory reset the phone and reach the Hello screen in front of you. If it asks for another Apple ID, don't buy it.",
  })

  return items
}

const buildSamsungChecks = (phoneName?: string): CheckItemData[] => {
  const nameUpper = phoneName?.toUpperCase() ?? ''
  const oldSMessage = /S(10|20|21|22)\b/.test(nameUpper)
    ? `${phoneName ?? 'This S-series model'} is no longer in production, so any seller claiming brand new stock is not being honest.`
    : null

  const checks: CheckItemData[] = [
    {
      step: 1,
      text: 'Dial *#0*# to open Samsung diagnostics. If nothing happens, treat the device as suspicious.',
    },
    {
      step: 2,
      text: 'Check Knox Warranty Void in Software Information. If it shows 1, the bootloader has been tampered with.',
    },
    {
      step: 3,
      text: "Open Samsung Members and confirm the app recognizes the phone as genuine Samsung hardware.",
    },
    {
      step: 4,
      text: 'Match the IMEI to the box and verify it on an IMEI checker before paying.',
    },
    {
      step: 5,
      text: 'If the IMEI history shows Knox Guard or remote lock risk, walk away.',
      warning: true,
    },
  ]

  if (oldSMessage) {
    checks.push({
      text: oldSMessage,
      warning: true,
    })
  }

  return checks
}

const buildAndroidChecks = (brandName: string): { beforePay: CheckItemData[]; brandNotes: CheckItemData[] } => {
  const brand = brandName.toLowerCase()

  const beforePay: CheckItemData[] = [
    {
      step: 1,
      text: 'Dial *#06#, write down the IMEI, and match it to the box.',
    },
    {
      step: 2,
      text: 'Verify the IMEI online to confirm the phone is not reported stolen and the market variant is real.',
    },
    {
      step: 3,
      text: 'Ask the seller to boot the phone from fully powered off in front of you.',
    },
    {
      step: 4,
      text: 'Test every physical control and port before paying.',
    },
    {
      step: 5,
      text: 'If the price is far below every similar listing, assume something is wrong until proven otherwise.',
      warning: true,
    },
  ]

  const brandNotes: CheckItemData[] = []

  if (brand === 'tecno') {
    brandNotes.push({
      text: 'Tecno has broad service coverage in Nigeria, and Camon/Spark lines are usually safer than imported flagship stock.',
    })
  }

  if (brand === 'infinix') {
    brandNotes.push({
      text: 'Infinix shares Transsion support with Tecno, but Zero and GT models are more likely to be gray-market imports.',
    })
  }

  if (brand === 'xiaomi' || brand === 'redmi') {
    brandNotes.push(
      {
        text: 'All Xiaomi and Redmi stock is effectively gray market in Nigeria, so factor service and parts access into the purchase.',
        warning: true,
      },
      {
        text: 'Confirm whether the device is on a global ROM or a China ROM before paying.',
      }
    )
  }

  if (brand === 'oneplus') {
    brandNotes.push(
      {
        text: 'OnePlus has no official service network in Nigeria, so repairs depend on Lagos specialists or third-party shops.',
        warning: true,
      },
      {
        text: 'Prefer OxygenOS global builds and verify the software version in Settings.',
      }
    )
  }

  if (brand === 'google' || brand === 'pixel') {
    brandNotes.push(
      {
        text: 'Pixel devices have no official local service support in Nigeria, so every unit should be treated as gray market.',
        warning: true,
      },
      {
        text: 'Verify the hardware variant carefully because some newer US Pixel models shift heavily toward eSIM.',
      }
    )
  }

  return { beforePay, brandNotes }
}

export const MustCheckPanel = ({ osType, brandName, phoneName }: MustCheckPanelProps) => {
  const [open, setOpen] = useState(false)

  const content = useMemo(() => {
    const isApple = osType === 'ios' || brandName.toLowerCase() === 'apple'
    const isSamsung = brandName.toLowerCase() === 'samsung'

    if (isApple) {
      const modelNumber = phoneName ? parseInt(phoneName.replace(/\D+/g, '').slice(0, 2), 10) : 0
      const isMagSafeEra = modelNumber >= 12
      const isEsimEra = modelNumber >= 14
      const isBrandNewEra = modelNumber >= 16

      return (
        <View style={{ gap: theme.spacing.md }}>
          <Section title="What sellers say - what it means">
            <View
              style={{
                borderRadius: theme.radii.lg,
                borderWidth: 1,
                borderColor: theme.colors.stroke,
                backgroundColor: theme.colors.surface,
                paddingHorizontal: theme.spacing.sm,
              }}
            >
              {buildIphoneTerms(isEsimEra).map((item) => (
                <TermRow key={item.term} term={item.term} verdict={item.verdict} tone={item.tone} />
              ))}
            </View>
          </Section>

          {(isEsimEra || isMagSafeEra || isBrandNewEra) ? (
            <Section title="Red flags for this model">
              {isEsimEra ? (
                <ChecklistItem
                  warning
                  text='US iPhone 14 and newer models should not have a physical SIM tray. If a LL/A unit does, it has likely been converted.'
                />
              ) : null}
              {isMagSafeEra ? (
                <ChecklistItem
                  warning
                  text='Test MagSafe before paying. If magnetic hold feels wrong, the back glass or battery may have been tampered with.'
                />
              ) : null}
              {isBrandNewEra ? (
                <ChecklistItem
                  warning
                  text='Brand-new stock is only realistic for the newest iPhone cycle. Treat older “brand new” claims with suspicion.'
                />
              ) : null}
            </Section>
          ) : null}

          <Section title="5 steps before paying">
            {buildIphoneChecks(isMagSafeEra).map((item) => (
              <ChecklistItem key={`${item.step ?? 'x'}-${item.text.slice(0, 18)}`} {...item} />
            ))}
          </Section>

          <Section title="Power tools">
            <ChecklistItem text='Apple coverage lookup is the best way to confirm warranty and activation status.' />
            <ChecklistItem text='IMEI lookup tools help you flag stolen or suspicious stock before paying.' />
            <ChecklistItem text='3uTools on Windows can expose replaced parts when you are doing a serious used-phone check.' />
          </Section>
        </View>
      )
    }

    if (isSamsung) {
      return (
        <View style={{ gap: theme.spacing.md }}>
          <Section title="Samsung-specific checks">
            {buildSamsungChecks(phoneName).map((item) => (
              <ChecklistItem key={`${item.step ?? 'x'}-${item.text.slice(0, 18)}`} {...item} />
            ))}
          </Section>

          <Section title="Gray market reality">
            <ChecklistItem text='A lot of Samsung stock in Nigeria comes from South African or Asian markets. That is usually fine for the hardware, but warranty support is the real tradeoff.' />
            <ChecklistItem text='Buy with service-center access in mind, especially for work phones or expensive Galaxy lines.' />
          </Section>
        </View>
      )
    }

    const android = buildAndroidChecks(brandName)

    return (
      <View style={{ gap: theme.spacing.md }}>
        <Section title="Before you pay">
          {android.beforePay.map((item) => (
            <ChecklistItem key={`${item.step ?? 'x'}-${item.text.slice(0, 18)}`} {...item} />
          ))}
        </Section>

        {android.brandNotes.length > 0 ? (
          <Section title={`${brandName}-specific notes`}>
            {android.brandNotes.map((item) => (
              <ChecklistItem key={item.text.slice(0, 24)} {...item} />
            ))}
          </Section>
        ) : null}
      </View>
    )
  }, [brandName, osType, phoneName])

  return (
    <View
      style={{
        borderRadius: theme.radii.xl,
        borderWidth: 1,
        borderColor: '#99F6E4',
        backgroundColor: theme.colors.accentSubtle,
        overflow: 'hidden',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((previous) => !previous)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          backgroundColor: pressed ? '#CCFBF1' : theme.colors.accentSubtle,
        })}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text
            style={{
              color: theme.colors.accentBrand,
              fontSize: 12,
              fontWeight: '800',
              letterSpacing: 0.4,
              textTransform: 'uppercase',
            }}
          >
            Must check before you buy
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
            Static buyer-intelligence guidance derived from the Decide web app.
          </Text>
        </View>
        <Text style={{ color: theme.colors.accentBrand, fontSize: 18, fontWeight: '700' }}>
          {open ? '-' : '+'}
        </Text>
      </Pressable>

      {open ? (
        <View
          style={{
            gap: theme.spacing.md,
            paddingHorizontal: theme.spacing.md,
            paddingBottom: theme.spacing.md,
            paddingTop: theme.spacing.xs,
            borderTopWidth: 1,
            borderTopColor: '#99F6E4',
          }}
        >
          {content}
        </View>
      ) : null}
    </View>
  )
}
