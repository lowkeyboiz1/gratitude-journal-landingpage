import { metadata as base } from '../metadata'

const title = 'Grati Memo · Chiếc giỏ cảm tạ & khu vườn cầu nguyện'
const description =
  'Chọn cảm xúc hôm nay, thả điều biết ơn vào chiếc giỏ nhỏ, rút lại mẩu kí ức xưa và giữ từng lời cầu nguyện trong khu vườn đêm của Grati Memo.'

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
