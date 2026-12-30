import { metadata as base } from '@landingpage/app/metadata'

const title = 'Grati Memo · Giỏ cảm tạ & khu vườn trên mây'
const description =
  'Gom những điều biết ơn nhỏ vào chiếc giỏ mây, mở lại từng mẩu kí ức và lưu giữ lời cầu nguyện theo phong cách ấm áp của Grati Memo.'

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
