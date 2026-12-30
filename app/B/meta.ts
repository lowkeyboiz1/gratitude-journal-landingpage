import { metadata as base } from '../metadata'
const title = 'Grati Memo · Chuyến thư qua biển'
const description = 'Ghi lại một điều bạn biết ơn, theo dõi lời cầu nguyện và mang về một tấm bưu thiếp của riêng mình.'
export const metadata = {
  ...base, title, description,
  openGraph: { ...base.openGraph, title, description },
  robots: { index: false, follow: false }
}
