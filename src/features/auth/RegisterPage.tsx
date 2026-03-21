import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { BANGLADESH_DIVISIONS, publicSelfRegistrationSchema } from '@shared/index'
import type { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { AppLogo } from '@/components/AppLogo'
import { Button } from '@/components/ui/Button'
import { FormField, SelectInput, TextAreaInput, TextInput } from '@/components/ui/FormField'
import { errorMessage } from '@/lib/api'
import { useAuth } from '@/providers/useAuth'

type RegisterValues = z.infer<typeof publicSelfRegistrationSchema>

export function RegisterPage() {
  const navigate = useNavigate()
  const { featureFlags, profile, publicSettings, register } = useAuth()
  const {
    register: registerField,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(publicSelfRegistrationSchema),
    defaultValues: {
      fullNameBn: '',
      fullNameEn: '',
      guardianName: '',
      email: '',
      phone: '',
      addressLine: '',
      area: '',
      district: '',
      password: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(values: RegisterValues) {
    try {
      await register(values)
      navigate('/app/account', { replace: true })
    } catch (submitError) {
      setError('root', { message: errorMessage(submitError) })
    }
  }

  if (!featureFlags?.online_registration_enabled) {
    return (
      <div className="auth-page">
        <section className="auth-page__hero auth-page__hero--editorial">
          <AppLogo profile={profile} />
          <div className="auth-metric-grid">
            <div className="auth-metric">
              <strong>অনলাইন নিবন্ধন বন্ধ</strong>
              <p>এই মুহূর্তে সদস্য নিবন্ধন শুধু লাইব্রেরি ডেস্ক থেকে নেওয়া হচ্ছে।</p>
            </div>
          </div>
        </section>
        <section className="auth-page__content">
          <div className="auth-card form-grid">
            <h1>এখনই নিজে নিবন্ধন করা যাচ্ছে না</h1>
            <p className="muted">দয়া করে লাইব্রেরি ডেস্ক, অফিসার, বা অ্যাডমিনের সাথে যোগাযোগ করুন।</p>
            <Link to="/login">
              <Button type="button" variant="ghost">
                লগইন পাতায় ফিরুন
              </Button>
            </Link>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="auth-page auth-page--wide">
      <section className="auth-page__hero auth-page__hero--editorial">
        <AppLogo profile={profile} />
        <div className="auth-metric-grid">
          <div className="auth-metric">
            <strong>নিজে সদস্য হোন</strong>
            <p>মোবাইল নম্বর, ঠিকানা, আর নিরাপদ পাসওয়ার্ড দিয়ে নিজস্ব সদস্য অ্যাকাউন্ট খুলুন।</p>
          </div>
          <div className="auth-metric">
            <strong>স্বয়ংক্রিয় কোড</strong>
            <p>সদস্য কোড ও ইউজার কোড সিস্টেম নিজেই তৈরি করবে, যেমন `MB-26-00001`।</p>
          </div>
          <div className="auth-metric">
            <strong>Bangla-first self service</strong>
            <p>নিবন্ধনের পর নিজের ধার, বকেয়া, ও সদস্য যাচাই পাতা এক জায়গা থেকেই দেখা যাবে।</p>
          </div>
        </div>
      </section>

      <section className="auth-page__content">
        <form className="auth-card auth-card--large form-grid" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <h1>নতুন সদস্য নিবন্ধন</h1>
            <p>
              {profile?.siteNameBn ?? 'কমিউনিটি লাইব্রেরি'}-তে নিজের সদস্য অ্যাকাউন্ট খুলুন। আপনার
              তথ্য পরে অ্যাডমিন যাচাই বা হালনাগাদ করতে পারবেন।
            </p>
          </div>

          {errors.root?.message ? <div className="error-banner">{errors.root.message}</div> : null}

          <div className="form-grid form-grid--two">
            <FormField label="নাম (বাংলা)" error={errors.fullNameBn?.message}>
              <TextInput {...registerField('fullNameBn')} />
            </FormField>
            <FormField label="নাম (English)" error={errors.fullNameEn?.message}>
              <TextInput {...registerField('fullNameEn')} />
            </FormField>
          </div>

          <div className="form-grid form-grid--two">
            <FormField label="অভিভাবকের নাম" error={errors.guardianName?.message}>
              <TextInput {...registerField('guardianName')} />
            </FormField>
            <FormField label="ইমেইল" error={errors.email?.message}>
              <TextInput type="email" placeholder="reader@example.com" {...registerField('email')} />
            </FormField>
          </div>

          <div className="form-grid form-grid--two">
            <FormField label="মোবাইল" error={errors.phone?.message}>
              <TextInput placeholder="01XXXXXXXXX" {...registerField('phone')} />
            </FormField>
            <FormField label="এলাকা" error={errors.area?.message}>
              <TextInput {...registerField('area')} />
            </FormField>
          </div>

          <div className="form-grid form-grid--two">
            <FormField label="বিভাগ" error={errors.district?.message}>
              <SelectInput {...registerField('district')}>
                <option value="">নির্বাচন করুন</option>
                {BANGLADESH_DIVISIONS.map((division) => (
                  <option key={division} value={division}>
                    {division}
                  </option>
                ))}
              </SelectInput>
            </FormField>
            <div className="register-note-card">
              <strong>যা হবে</strong>
              <p className="muted">
                নিবন্ধনের পর আপনি সাথে সাথে সাইন-ইন অবস্থায় প্রবেশ করবেন, আর সদস্য যাচাই লিংক পাবেন।
              </p>
            </div>
          </div>

          <FormField label="ঠিকানা" error={errors.addressLine?.message}>
            <TextAreaInput {...registerField('addressLine')} />
          </FormField>

          <div className="form-grid form-grid--two">
            <FormField label="পাসওয়ার্ড" error={errors.password?.message}>
              <TextInput type="password" {...registerField('password')} />
            </FormField>
            <FormField label="পাসওয়ার্ড নিশ্চিত করুন" error={errors.confirmPassword?.message}>
              <TextInput type="password" {...registerField('confirmPassword')} />
            </FormField>
          </div>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'নিবন্ধন হচ্ছে...' : 'নিবন্ধন সম্পন্ন করুন'}
          </Button>

          <div className="auth-inline-links">
            <span className="muted">আগে থেকেই অ্যাকাউন্ট আছে?</span>
            <Link to="/login" className="auth-inline-link">
              লগইন করুন
            </Link>
            {publicSettings?.menu.catalog !== false ? (
              <Link to="/catalog" className="auth-inline-link">
                ক্যাটালগ দেখুন
              </Link>
            ) : null}
          </div>
        </form>
      </section>
    </div>
  )
}
