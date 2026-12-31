import { metadata as base } from '@landingpage/app/metadata'

const title = 'Grati Memo · Đảo Thác Ngọc & Chiếc Giỏ Cảm Tạ 3D'
const description =
  'Khám phá hòn đảo thác ngọc bích 3D của Grati Memo: chạm vào chiếc giỏ mây để thả sao tạo sóng mặt hồ, viết lời cảm tạ bay qua cầu gỗ, xoay hộp nhạc ký ức và thả đèn trời đêm sao.'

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
