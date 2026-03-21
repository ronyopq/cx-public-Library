import { createContext } from 'react'
import type {
  FeatureFlags,
  PublicSelfRegistrationResult,
  PublicSiteSettings,
  SessionUser,
  SiteMetadataSettings,
  SiteProfileSettings,
  SocialLink,
} from '@shared/index'

export interface AuthContextValue {
  loading: boolean
  bootstrapRequired: boolean
  user: SessionUser | null
  featureFlags: FeatureFlags | null
  profile: SiteProfileSettings | null
  metadata: SiteMetadataSettings | null
  publicSettings: PublicSiteSettings | null
  socialLinks: SocialLink[]
  error: string | null
  refreshSession: () => Promise<void>
  login: (payload: { email: string; password: string }) => Promise<void>
  register: (
    payload: {
      fullNameBn: string
      fullNameEn?: string | null
      guardianName?: string | null
      email: string
      phone: string
      addressLine: string
      area?: string | null
      district?: string | null
      password: string
      confirmPassword: string
    },
  ) => Promise<PublicSelfRegistrationResult>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
