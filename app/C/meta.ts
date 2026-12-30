import { metadata as base } from '../metadata'

const title = 'Grati Memo · Chiếc giỏ cảm tạ & cầu nguyện'
const description =
  'Chọn cảm xúc hôm nay, thả điều biết ơn vào chiếc giỏ nhỏ và lưu giữ từng lời cầu nguyện theo cách nhẹ nhàng nhất.'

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
