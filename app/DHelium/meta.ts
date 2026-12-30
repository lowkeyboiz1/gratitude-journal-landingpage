import { metadata as base } from '../metadata'

const title = 'Grati Memo · Giỏ cảm tạ & vườn cầu nguyện'
const description =
  'Gom những điều nhỏ vào chiếc giỏ mây, rút lại mẩu ký ức ấm áp và thắp sáng từng lời cầu nguyện trong vườn đêm.'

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
