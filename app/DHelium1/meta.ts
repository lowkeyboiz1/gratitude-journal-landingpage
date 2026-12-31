import { metadata as base } from '../metadata'

const title = 'Grati Memo · Hệ hành tinh cảm tạ'
const description =
  'Khám phá sáu hành tinh 3D thu nhỏ của riêng bạn: hành tinh mây cảm tạ, nhà kính tâm trạng, thư viện gió, vườn hoa quỹ đạo, hành tinh đêm sao và xưởng kỷ niệm.'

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
