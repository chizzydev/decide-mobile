import { Text, View } from 'react-native'

import { AppScreen } from '@/components/screen/AppScreen'
import { AppButton } from '@/components/ui/AppButton'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import { useRouter } from 'expo-router'
import { env } from '@/config/env'

type InfoSection = {
  title: string
  body: string[]
}

const Section = ({ section }: { section: InfoSection }) => (
  <SurfaceCard style={{ gap: theme.spacing.sm }}>
    <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '900' }}>
      {section.title}
    </Text>
    {section.body.map((paragraph) => (
      <Text key={paragraph} style={{ color: theme.colors.inkSoft, fontSize: 14, lineHeight: 22 }}>
        {paragraph}
      </Text>
    ))}
  </SurfaceCard>
)

const HOW_IT_WORKS: InfoSection[] = [
  {
    title: 'Tell Decide what matters',
    body: [
      'Start with your budget, preferred operating system, brand preference, usage needs, and the tradeoffs you care about most.',
    ],
  },
  {
    title: 'Decide reads the market',
    body: [
      'We combine Nigerian price tracking, phone fit, ownership risk, support outlook, and marketplace context so the answer is more useful than a plain spec list.',
    ],
  },
  {
    title: 'Check before money moves',
    body: [
      'Use verdict pages, trusted store prices, Jiji leads, watchlist, alerts, and used-phone checks to decide whether to buy now, wait, compare, or walk away.',
    ],
  },
]

const ABOUT: InfoSection[] = [
  {
    title: 'A decision layer, not a specs dump',
    body: [
      'Specs matter, but Nigerian buyers also need to know whether the price is fair today, whether support is realistic, whether the unit is risky, and whether a nearby alternative makes more sense.',
    ],
  },
  {
    title: 'Trusted prices and marketplace leads stay separate',
    body: [
      'Jumia and Slot are treated as trusted retail signals. Jiji is treated as a marketplace lane: useful for cheaper opportunities, but always framed as a lead to inspect, not a safe-to-pay verdict.',
    ],
  },
  {
    title: 'Built around real budgets',
    body: [
      'Decide does not shame older phones or push upgrades for the sake of it. It explains the tradeoff clearly so buyers can decide whether to stretch, wait, compare, or buy what already fits their reality.',
    ],
  },
  {
    title: 'Trust before monetization',
    body: [
      'The recommendation layer is designed around fit, value, price timing, support, repair, resale, and risk. No sponsored ranking should override the core buying advice.',
    ],
  },
  {
    title: 'Contact Decide',
    body: [
      `For support, corrections, or product feedback, email ${env.supportEmail}.`,
    ],
  },
]

const PRIVACY: InfoSection[] = [
  {
    title: 'Information we collect',
    body: [
      'Decide collects the information needed to operate your account and phone decision features. This may include your name, email address, saved phones, watchlist activity, price alerts, reviews, alert preferences, and Alert Pro payment status.',
      'We may also collect basic technical information such as device type, browser, app version, IP address, usage events, error logs, and security signals so we can keep Decide reliable, secure, and useful.',
    ],
  },
  {
    title: 'How we use your information',
    body: [
      'We use your information to authenticate your account, sync your watchlist, deliver alerts, process subscription status, improve recommendations, prevent abuse, investigate errors, and protect the integrity of Decide.',
      'We do not sell your personal information. Payment card or bank details are handled by the payment provider. Decide stores only the payment reference, provider status, and subscription result needed to activate and support Alert Pro.',
    ],
  },
  {
    title: 'Alerts, marketplace leads, and third parties',
    body: [
      'Price alerts and marketplace leads depend on tracked store and listing data. If you open a third-party store, payment provider, or marketplace listing, their own privacy policy applies to what you do there.',
      'Jiji and other marketplace leads are treated as seller-led opportunities, not guaranteed safe deals. Avoid sharing sensitive information with sellers until you have verified the listing and handoff process.',
    ],
  },
  {
    title: 'Your choices',
    body: [
      'You can remove saved phones, delete alerts, sign out, and manage account-owned activity from Decide. You can also contact support if you need help with your account or want certain information reviewed.',
      `Support email: ${env.supportEmail}.`,
      'If you use Alert Pro, access lasts for the paid 30-day period. You can stop renewing the plan when the period ends.',
    ],
  },
  {
    title: 'Security and retention',
    body: [
      'We use reasonable technical and operational safeguards to protect account and alert data. No online system is perfect, so you should also protect your login details and avoid sharing sensitive payment or account information with sellers.',
      'We keep information for as long as needed to provide Decide, comply with obligations, prevent fraud, resolve disputes, and improve the product.',
    ],
  },
  {
    title: 'Updates',
    body: [
      'We may update this Privacy Policy as Decide grows. When changes are meaningful, we will make reasonable efforts to make the updated policy easy to find.',
    ],
  },
]

const TERMS: InfoSection[] = [
  {
    title: 'What Decide provides',
    body: [
      'Decide provides phone research, recommendation, comparison, price intelligence, watchlist, alert, marketplace context, and buying guidance for Nigerian phone buyers.',
      'Decide is an advisory product. It does not guarantee that any phone, seller, price, store listing, marketplace listing, warranty, or payment path will remain available, accurate, safe, or suitable for you.',
    ],
  },
  {
    title: 'Your responsibility before buying',
    body: [
      'You are responsible for verifying the phone, seller, condition, warranty, variant, RAM, storage, IMEI, iCloud or lock status, payment method, delivery, and handoff before you pay.',
      'Do not rely on a low price alone. If a listing looks unusually cheap, incomplete, mismatched, rushed, or unsafe, treat it as risky until independently verified.',
    ],
  },
  {
    title: 'Prices, alerts, and availability',
    body: [
      'Prices can change after Decide records them. Alerts depend on available tracked data and may be delayed, missed, duplicated, or affected by store changes, network issues, scraping limitations, listing errors, or marketplace volatility.',
      'Trusted retail prices and Jiji marketplace leads are deliberately separated. A marketplace lead is not a safe-to-pay recommendation; it is a prompt to inspect carefully.',
    ],
  },
  {
    title: 'Alert Pro',
    body: [
      'Alert Pro is N500 for 30 days and unlocks higher alert limits, Smart Nearby Alerts, and optional Jiji marketplace leads. Paid access is activated only after verified payment confirmation from the payment provider.',
      'Decide may adjust pricing, feature limits, or availability over time. Active paid periods will keep the access granted for that period unless fraud, abuse, chargeback misuse, or technical misuse is detected.',
    ],
  },
  {
    title: 'Fair use',
    body: [
      'You agree not to misuse Decide, scrape it aggressively, attack the service, bypass security controls, manipulate payments, abuse alerts, submit misleading reviews, or interfere with other users.',
      'We may limit, suspend, or remove access where we reasonably believe an account is being used for fraud, spam, abuse, security attacks, or activity that harms Decide or its users.',
    ],
  },
  {
    title: 'Third-party services',
    body: [
      'Decide may link to stores, marketplaces, payment providers, or other third-party services. Those services are controlled by their owners, not Decide.',
      'When you leave Decide or interact with a third-party service, their terms, policies, prices, seller rules, and dispute processes apply.',
    ],
  },
  {
    title: 'Changes to these terms',
    body: [
      'We may update these Terms of Use as Decide changes. Continued use of Decide after updates means you accept the revised terms.',
    ],
  },
]

const CONTENT = {
  'how-it-works': {
    eyebrow: 'How Decide works',
    title: 'Three steps to a clearer phone decision',
    subtitle: 'Decide turns budget, priorities, prices, and risk into practical buying guidance.',
    sections: HOW_IT_WORKS,
  },
  about: {
    eyebrow: 'About Decide',
    title: 'Built for the Nigerian phone market',
    subtitle:
      'Decide helps people buy phones with clearer context: real Nigerian prices, ownership risk, marketplace caution, and advice that respects actual budgets.',
    sections: ABOUT,
  },
  privacy: {
    eyebrow: 'Privacy Policy',
    title: 'Privacy Policy',
    subtitle: 'How Decide handles account, alert, payment-status, and product usage information.',
    sections: PRIVACY,
  },
  terms: {
    eyebrow: 'Terms of Use',
    title: 'Terms of Use',
    subtitle: 'The rules and responsibilities for using Decide safely and fairly.',
    sections: TERMS,
  },
} as const

export const InfoScreen = ({ page }: { page: keyof typeof CONTENT }) => {
  const router = useRouter()
  const content = CONTENT[page]

  return (
    <AppScreen eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle}>
      <View style={{ gap: theme.spacing.md }}>
        {content.sections.map((section) => (
          <Section key={section.title} section={section} />
        ))}
      </View>
      <SurfaceCard style={{ gap: theme.spacing.sm, backgroundColor: theme.colors.accentSubtle }}>
        <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '900' }}>
          Ready to keep deciding?
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          Go back to the main phone-buying flow whenever you are ready.
        </Text>
        <AppButton onPress={() => router.push('/home' as never)}>Back to Decide</AppButton>
      </SurfaceCard>
    </AppScreen>
  )
}
