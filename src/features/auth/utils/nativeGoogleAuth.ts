import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin'
import { Platform } from 'react-native'

import { env } from '@/config/env'

let configured = false

const isAndroidNativeGoogleAuthTarget = Platform.OS === 'android'

const configureGoogleSignin = () => {
  if (configured) return

  GoogleSignin.configure({
    webClientId: env.googleWebClientId,
  })

  configured = true
}

const getModuleErrorMessage = (message?: string) => {
  if (!message) return null

  const normalized = message.toLowerCase()
  if (normalized.includes('developer_error')) {
    return 'Google sign-in reached the Android native flow, but this exact APK is not matched in Google Cloud yet. Keep EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID set to the Web OAuth client ID, then confirm Google Cloud has an Android OAuth client for package com.decide.mobile and the SHA-1 used to sign this APK.'
  }

  if (
    normalized.includes('native module') ||
    normalized.includes('turbomodule') ||
    normalized.includes('play services') ||
    normalized.includes('not been linked')
  ) {
    return 'Native Google sign-in needs an Android development or release build with the correct Google client setup. Expo Go and the web preview do not include this flow.'
  }

  return null
}

const toGoogleAuthError = (error: unknown) => {
  const candidate = error as { code?: string; message?: string }

  switch (candidate.code) {
    case statusCodes.SIGN_IN_CANCELLED:
      return new Error('Google sign-in was cancelled.')
    case statusCodes.IN_PROGRESS:
      return new Error('Google sign-in is already in progress.')
    case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
      return new Error(
        'Google Play Services is missing or needs an update on this device.'
      )
    default: {
      const moduleMessage = getModuleErrorMessage(candidate.message)
      if (moduleMessage) return new Error(moduleMessage)

      return new Error(
        candidate.message || 'Google sign-in could not be completed.'
      )
    }
  }
}

export const getNativeGoogleAuthState = () => {
  if (!isAndroidNativeGoogleAuthTarget) {
    return {
      canAttempt: false,
      helperText:
        'Native Google sign-in is currently enabled for Android builds only. The browser preview keeps the email and password flow.',
    }
  }

  if (!env.googleWebClientId) {
    return {
      canAttempt: false,
      helperText:
        'Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID to enable native Google sign-in on Android.',
    }
  }

  return {
    canAttempt: true,
    helperText:
      'Native Google sign-in runs in Android development or release builds. Expo Go does not include this native flow.',
  }
}

const resetNativeGoogleSelection = async () => {
  try {
    if (GoogleSignin.hasPreviousSignIn()) {
      await GoogleSignin.signOut()
    }
  } catch {
    // If clearing the cached Google choice fails, continue into the chooser flow.
  }
}

export const beginNativeGoogleSignIn = async (): Promise<string> => {
  const authState = getNativeGoogleAuthState()
  if (!authState.canAttempt) {
    throw new Error(authState.helperText)
  }

  configureGoogleSignin()

  try {
    await GoogleSignin.hasPlayServices({
      showPlayServicesUpdateDialog: true,
    })

    // Clear the app-level cached Google selection so interactive sign-in shows
    // the account chooser instead of silently reusing the last Gmail.
    await resetNativeGoogleSelection()

    const response = await GoogleSignin.signIn()

    if (response.type === 'cancelled') {
      throw new Error('Google sign-in was cancelled.')
    }

    const idToken = response.data.idToken
    if (!idToken) {
      throw new Error(
        'Google sign-in did not return an ID token. Check your Google client configuration.'
      )
    }

    return idToken
  } catch (error) {
    throw toGoogleAuthError(error)
  }
}
