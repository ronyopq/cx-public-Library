import { useParams } from 'react-router-dom'
import type { PublicMemberVerification } from '@shared/index'
import { useQuery } from '@tanstack/react-query'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/LoadingState'
import { apiRequest, errorMessage } from '@/lib/api'

const STATUS_LABEL: Record<PublicMemberVerification['memberStatus'], string> = {
  active: 'সক্রিয়',
  inactive: 'নিষ্ক্রিয়',
  suspended: 'স্থগিত',
  expired: 'মেয়াদোত্তীর্ণ',
}

export function PublicMemberVerificationPage() {
  const { memberCode } = useParams<{ memberCode: string }>()
  const query = useQuery({
    queryKey: ['public-member-verification', memberCode],
    enabled: Boolean(memberCode),
    queryFn: () =>
      apiRequest<PublicMemberVerification>(
        `/api/public/members/${encodeURIComponent(memberCode ?? '')}`,
      ),
  })

  if (query.isLoading) {
    return <LoadingState label="সদস্য যাচাই তথ্য লোড হচ্ছে..." />
  }

  if (!query.data) {
    return (
      <EmptyState
        title="সদস্য যাচাই তথ্য পাওয়া যায়নি"
        description={errorMessage(query.error)}
      />
    )
  }

  const member = query.data
  const badgeTone =
    member.memberStatus === 'active'
      ? 'success'
      : member.memberStatus === 'expired'
        ? 'warning'
        : 'danger'

  return (
    <div className="page-stack">
      <section className="content-card verification-hero">
        <p className="public-hero__eyebrow">Member Verification</p>
        <h1>{member.fullNameBn}</h1>
        <div className="verification-meta-row">
          <Badge tone={badgeTone}>{STATUS_LABEL[member.memberStatus]}</Badge>
          <span>{member.memberCode}</span>
        </div>
        <p className="muted">
          এই পাতাটি জনসাধারণের জন্য নিরাপদ সদস্য যাচাই তথ্য দেখায়। ব্যক্তিগত ধার বা আর্থিক তথ্য এখানে
          প্রকাশ করা হয় না।
        </p>
      </section>

      <section className="verification-grid">
        <article className="stat-card">
          <p className="muted">সদস্য কোড</p>
          <strong>{member.memberCode}</strong>
        </article>
        {member.fullNameEn ? (
          <article className="stat-card">
            <p className="muted">English name</p>
            <strong>{member.fullNameEn}</strong>
          </article>
        ) : null}
        <article className="stat-card">
          <p className="muted">যোগদানের তারিখ</p>
          <strong>{member.joinedAt.slice(0, 10)}</strong>
        </article>
        <article className="stat-card">
          <p className="muted">মেয়াদ শেষ</p>
          <strong>{member.membershipExpiresAt?.slice(0, 10) ?? 'প্রযোজ্য নয়'}</strong>
        </article>
      </section>
    </div>
  )
}
