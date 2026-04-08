type CapabilityCopy = {
  eyebrow: string
  title: string
  message: string
}

type MobileCapability = {
  phase: 'phase_2' | 'phase_3'
  blocker: string
  guest: CapabilityCopy
  signedIn: CapabilityCopy
  helperText?: string
}

export type MobileCapabilityKey =
  | 'saved_sync'
  | 'account_parity'
  | 'review_write'
  | 'native_oauth'
  | 'authenticated_alerts'

export const MOBILE_CAPABILITIES: Record<MobileCapabilityKey, MobileCapability> = {
  saved_sync: {
    phase: 'phase_2',
    blocker: 'Guests still need authenticated sign-in before saved phones can sync across devices.',
    guest: {
      eyebrow: 'Sign in to save',
      title: 'Sign in to sync your saved phones',
      message:
        'Saved phones now sync against your Decide account on mobile. Guests can still browse, compare, analyze, and use the AI agent, but account-backed saving starts after sign-in.',
    },
    signedIn: {
      eyebrow: 'Saved sync is live',
      title: 'Your saved phones now follow your Decide account',
      message:
        'Browse and phone detail now save directly to your synced shortlist on mobile, using the same account identity Decide already recognizes.',
    },
  },
  account_parity: {
    phase: 'phase_2',
    blocker: 'Secondary account surfaces are still being brought to full parity, but core account security is now live.',
    guest: {
      eyebrow: 'Not signed in',
      title: 'Sign in to manage your Decide account',
      message:
        'Sign in to edit your profile, manage your password if you use credentials, view your saved phones, and control account-owned alerts and reviews from mobile.',
    },
    signedIn: {
      eyebrow: 'Your account is protected',
      title: 'Manage your Decide account from mobile',
      message:
        'Update your profile, manage your password if you use email sign-in, and control the saved phones, alerts, and reviews tied to your Decide account.',
    },
  },
  review_write: {
    phase: 'phase_2',
    blocker: 'Guests still need authenticated sign-in before they can write or manage reviews on mobile.',
    guest: {
      eyebrow: 'Sign in to review',
      title: 'Write a review from your Decide account',
      message:
        'You can already read and report reviews here. Sign in before writing so Decide can tie your review to the correct account and keep one owner review per phone.',
    },
    signedIn: {
      eyebrow: 'Reviews are live',
      title: 'Write and manage your own review on mobile',
      message:
        'Your Decide session can now submit one review per phone and remove your own review later if you change your mind. Public review reading and reporting stay live for everyone.',
    },
  },
  native_oauth: {
    phase: 'phase_2',
    blocker: 'Android-first native Google sign-in now depends on the Google client setup and a real Android build, not Expo Go or the browser preview.',
    guest: {
      eyebrow: 'Google sign-in on Android',
      title: 'Continue with Google from your Android build',
      message:
        'Google sign-in now uses the secure mobile auth contract on Android builds. The browser preview still keeps the email and password flow, and Expo Go does not include this native Google path.',
    },
    signedIn: {
      eyebrow: 'Google sign-in on Android',
      title: 'Native Google auth now uses your secure mobile session',
      message:
        'Google sign-in now uses the same secure mobile session contract as the rest of your Decide account flows on Android builds.',
    },
    helperText:
      'Native Google sign-in now runs on Android development or release builds. Expo Go and the browser preview keep the email/password flow.',
  },
  authenticated_alerts: {
    phase: 'phase_2',
    blocker: 'Alerts are intentionally account-only so Decide can protect inboxes and preserve sender trust.',
    guest: {
      eyebrow: 'Sign in to set alerts',
      title: 'Price alerts now belong to your Decide account',
      message:
        'Decide no longer manages alerts through raw email entry on mobile. Sign in first so alerts stay tied to your account, your history, and a protected delivery email.',
    },
    signedIn: {
      eyebrow: 'Alerts are live',
      title: 'Manage price alerts tied to your Decide account',
      message:
        'Your alert list, target prices, and removals now go through authenticated account ownership. Free accounts can keep up to 3 active alerts, with rate limits to prevent abuse.',
    },
  },
}

export const getMobileCapabilityCopy = (
  key: MobileCapabilityKey,
  hasSession: boolean
) => (hasSession ? MOBILE_CAPABILITIES[key].signedIn : MOBILE_CAPABILITIES[key].guest)
