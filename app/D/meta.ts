import { metadata as base } from '../metadata'

const title = 'Grati Memo · Khu vườn & Chiếc giỏ cảm tạ 3D'
const description =
  'Trải nghiệm cuộn 3D theo phong cách Grati Memo: thả ngôi sao biết ơn vào chiếc giỏ mây, mở lại lá thư ký ức và gửi gắm lời cầu nguyện dưới trời sao.'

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
