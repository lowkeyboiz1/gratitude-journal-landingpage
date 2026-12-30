import type { Metadata } from 'next'
import star from '../assets/star.webp'
const title = 'Grati Memo · Nhật kí cảm tạ và cầu nguyện'
const description = 'Chọn cảm xúc hôm nay, ghi lại điều bạn biết ơn và theo dõi những lời cầu nguyện của mình.'
export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, locale: 'vi_VN', type: 'website' },
  icons: { icon: star.src }
}
