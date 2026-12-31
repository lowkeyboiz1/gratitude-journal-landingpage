import { metadata as base } from '@landingpage/app/metadata'

const title = 'Grati Memo · Đài thiên văn ký ức 3D'
const description =
  'Khám phá thế giới 3D ánh sáng hổ phách và pha lê của Grati Memo: lăng kính cảm xúc, thư viện xoắn ốc ký ức, vườn treo ba tầng thác nước và hồ đèn trời đêm sao.'

export const metadata = {
  ...base,
  title,
  description,
  openGraph: {
    ...base.openGraph,
    title,
    description
  },
  robots: { index: false, follow: false }
}
