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
  { term: 'Brand new, not activated', verdict: 'Best case, but verify serial and activation yourself', tone: 'safe' },
  { term: 'Brand new, activated', verdict: 'Can be fine, but warranty clock may already be running', tone: 'caution' },
  { term: 'UK used / US used', verdict: 'Condition matters more than the country label', tone: 'caution' },
  {
    term: 'LL/A or US model',
    verdict: isEsimEra ? 'US iPhone 14+ is eSIM-only; SIM tray is a red flag' : 'Check lock status and SIM behavior',
    tone: isEsimEra ? 'danger' : 'caution',
  },
  { term: 'ZP/A or Hong Kong stock', verdict: 'Often dual physical SIM; still verify IMEI and condition', tone: 'safe' },
  { term: 'CH/A or China stock', verdict: 'Usually dual SIM and no eSIM; resale can be lower', tone: 'caution' },
  { term: 'ZA/A or Africa stock', verdict: 'Usually easier for Nigerian SIM use', tone: 'safe' },
  { term: 'Refurbished', verdict: 'Only acceptable if the seller says exactly what changed', tone: 'caution' },
  { term: 'Converted / panel changed / Face ID not working', verdict: 'Walk away unless you truly know what you are buying', tone: 'danger' },
  { term: 'Locked / bypassed / owner will remove iCloud later', verdict: 'Do not pay', tone: 'danger' },
]

const buildIphoneChecks = (
  isMagSafeEra: boolean
): CheckItemData[] => {
  const items: CheckItemData[] = [
    {
      step: 1,
      text: 'Open Settings > General > About. Match model number, serial, IMEI, storage, and SIM status with what the seller advertised.',
    },
    {
      step: 2,
      text: "Check Apple's coverage lookup with the serial number. Treat older 'brand new' claims as old stock unless activation and warranty details make sense.",
    },
    {
      step: 3,
      text: 'Check Battery Health. Below 80% is not automatic rejection, but the price should clearly reflect a battery replacement soon.',
    },
    {
      step: 4,
      text: 'Test Face ID, True Tone, cameras, flash, speakers, microphone, earpiece, charging port, Wi-Fi, Bluetooth, hotspot, and both volume buttons.',
    },
  ]

  if (isMagSafeEra) {
    items.push({
      text: 'Test MagSafe with a real MagSafe charger or accessory. Weak alignment can point to back-glass or internal repair issues.',
      warning: true,
    })
  }

  items.push({
    step: 5,
    text: 'Ask for a full erase in front of you and reach the Hello screen. If Activation Lock appears, do not buy.',
  })

  return items
}

const buildSamsungChecks = (phoneName?: string): CheckItemData[] => {
  const nameUpper = phoneName?.toUpperCase() ?? ''
  const oldSMessage = /S(10|20|21|22)\b/.test(nameUpper)
    ? `${phoneName ?? 'This S-series model'} should be treated as used or old stock. Be suspicious of a casual 'brand new' claim unless warranty and activation proof are clean.`
    : null

  const checks: CheckItemData[] = [
    {
      step: 1,
      text: 'Run Samsung Members diagnostics for screen, touch, camera, speaker, microphone, sensors, charging, and battery.',
    },
    {
      step: 2,
      text: 'Dial *#0#* if available. Some carrier or region builds may block it, so use Samsung Members as the backup check.',
    },
    {
      step: 3,
      text: 'Check Settings > About phone > Software information. Knox Warranty Void 0x1 means the security fuse has been tripped.',
    },
    {
      step: 4,
      text: 'Inspect the display on white, grey, and black screens for green lines, burn-in, dead pixels, and touch dead zones.',
    },
    {
      step: 5,
      text: 'Check IMEI, region, and network behavior with your SIM. Do not rely on the box alone.',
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
      text: "Factory reset protection matters. After reset, the phone must not ask for the previous owner's Google account.",
    },
    {
      step: 3,
      text: 'Insert your SIM and test calls, data, hotspot, network mode, and both SIM slots where available.',
    },
    {
      step: 4,
      text: 'Test screen brightness, touch, fingerprint, face unlock, cameras, flash, speaker, microphone, earpiece, vibration, and buttons.',
    },
    {
      step: 5,
      text: 'Plug it in and confirm fast charging starts. Check the port for looseness, heat, and cable sensitivity.',
    },
    {
      step: 6,
      text: 'A very large discount is not free money. Ask what you are accepting: weak battery, repaired screen, network issue, or no after-sale support.',
      warning: true,
    },
  ]

  const brandNotes: CheckItemData[] = []

  if (brand === 'tecno' || brand === 'infinix' || brand === 'itel') {
    brandNotes.push({
      text: `${brandName} usually has better local repair reach through the Transsion/Carlcare ecosystem.`,
    }, {
      text: 'Check charging speed, speaker loudness, touch response, camera focus, and battery drain. These matter more than benchmark talk in this price range.',
    })
  }

  if (brand === 'xiaomi' || brand === 'redmi' || brand === 'poco') {
    brandNotes.push(
      {
        text: 'Confirm Global ROM or the exact region ROM. China ROM can affect Google services, notifications, and resale.',
        warning: true,
      },
      {
        text: 'Check Play Protect certification in the Play Store settings. If it is not certified, ask why before paying.',
      },
      {
        text: 'Check bootloader status in developer settings if available. An unlocked bootloader can mean custom software history.',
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
        text: 'Confirm OxygenOS/global software, SIM behavior, fast charging, fingerprint, camera focus, and screen condition.',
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
        text: 'Test your SIM, mobile data, hotspot, calls, and 4G/5G behavior before paying. Do not assume every imported unit behaves the same.',
      }
    )
  }

  if (brand === 'oppo' || brand === 'vivo' || brand === 'realme') {
    brandNotes.push(
      {
        text: `For ${brandName}, confirm warranty path with the seller because after-sales support varies by model and source.`,
      },
      {
        text: 'If the price is close to a newer Samsung, Redmi, Tecno, or Infinix with easier parts, compare repair risk before paying.',
        warning: true,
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
      const isOlderIphone = modelNumber > 0 && modelNumber <= 13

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

          {(isEsimEra || isMagSafeEra || isOlderIphone) ? (
            <Section title="Model-specific checks">
              {isEsimEra ? (
                <ChecklistItem
                  warning
                  text='For US iPhone 14 and newer models, there should be no physical SIM tray. A tray on an LL/A unit usually means the body was modified.'
                />
              ) : null}
              {isOlderIphone ? (
                <ChecklistItem
                  warning
                  text='For iPhone 11, 12, or 13, condition is the deal. A clean unit is fine; a cheap one with weak battery, broken Face ID, or display history is not a bargain.'
                />
              ) : null}
            </Section>
          ) : null}

          <Section title="Before you pay">
            {buildIphoneChecks(isMagSafeEra).map((item) => (
              <ChecklistItem key={`${item.step ?? 'x'}-${item.text.slice(0, 18)}`} {...item} />
            ))}
          </Section>

          <Section title="Useful tools">
            <ChecklistItem text='Apple Coverage is the official warranty and activation check.' />
            <ChecklistItem text='3uTools can reveal battery cycles and some replaced parts, but use it as a helpful signal, not the only proof.' />
            <ChecklistItem text='IMEI/history sites can help, but they are third-party tools. Still insist on physical checks before paying.' />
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
        borderColor: '#CCFBF1',
        backgroundColor: theme.colors.surface,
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
          paddingVertical: theme.spacing.md,
          backgroundColor: pressed ? theme.colors.accentSubtle : theme.colors.surface,
        })}
      >
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
          <View
            style={{
              width: 24,
              height: 24,
              borderRadius: theme.radii.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.colors.warningSubtle,
            }}
          >
            <Text style={{ color: theme.colors.warning, fontSize: 15, fontWeight: '900' }}>
              !
            </Text>
          </View>
          <Text
            style={{
              flex: 1,
              color: theme.colors.ink,
              fontSize: 13,
              fontWeight: '900',
              letterSpacing: 0.7,
              textTransform: 'uppercase',
            }}
          >
            Must Check Before You Buy
          </Text>
        </View>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 20, fontWeight: '800' }}>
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
            borderTopColor: theme.colors.stroke,
          }}
        >
          {content}
        </View>
      ) : null}
    </View>
  )
}
