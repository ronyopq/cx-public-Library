import { useParams } from 'react-router-dom'
import type { PublicReceiptVerification } from '@shared/index'
import { useQuery } from '@tanstack/react-query'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/LoadingState'
import { apiRequest, errorMessage } from '@/lib/api'

export function PublicReceiptVerificationPage() {
  const { receiptCode } = useParams<{ receiptCode: string }>()
  const query = useQuery({
    queryKey: ['public-receipt-verification', receiptCode],
    enabled: Boolean(receiptCode),
    queryFn: () =>
      apiRequest<PublicReceiptVerification>(
        `/api/public/receipts/${encodeURIComponent(receiptCode ?? '')}`,
      ),
  })

  if (query.isLoading) {
    return <LoadingState label="রসিদ যাচাই তথ্য লোড হচ্ছে..." />
  }

  if (!query.data) {
    return (
      <EmptyState title="রসিদ যাচাই তথ্য পাওয়া যায়নি" description={errorMessage(query.error)} />
    )
  }

  const receipt = query.data

  return (
    <div className="page-stack">
      <section className="content-card verification-hero">
        <p className="public-hero__eyebrow">Receipt Verification</p>
        <h1>{receipt.receiptNo}</h1>
        <div className="verification-meta-row">
          <Badge tone="success">যাচাইকৃত</Badge>
          <span>{receipt.feeTypeNameBn}</span>
        </div>
        <p className="muted">
          এই রসিদটি সিস্টেমে সংরক্ষিত আছে। প্রয়োজনে স্টাফ ঐতিহাসিক তথ্য থেকে রসিদ reprint করতে পারবেন।
        </p>
      </section>

      <section className="verification-grid">
        <article className="stat-card">
          <p className="muted">রসিদ নম্বর</p>
          <strong>{receipt.receiptNo}</strong>
        </article>
        <article className="stat-card">
          <p className="muted">সদস্য</p>
          <strong>{receipt.memberNameBn ?? 'পাবলিক/সাধারণ'}</strong>
          {receipt.memberCode ? <p className="muted">{receipt.memberCode}</p> : null}
        </article>
        <article className="stat-card">
          <p className="muted">পেমেন্ট ধরন</p>
          <strong>{receipt.paymentMethodNameBn}</strong>
        </article>
        <article className="stat-card">
          <p className="muted">পরিশোধিত অঙ্ক</p>
          <strong>৳ {receipt.totalAmount.toLocaleString('bn-BD')}</strong>
        </article>
        <article className="stat-card">
          <p className="muted">পরিশোধের সময়</p>
          <strong>{receipt.paidAt.slice(0, 10)}</strong>
        </article>
      </section>
    </div>
  )
}
