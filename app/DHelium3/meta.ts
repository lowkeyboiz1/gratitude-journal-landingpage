import { metadata as base } from '@landingpage/app/metadata'

const title = 'Grati Memo · Nhà kính gốm sứ & Chiếc giỏ cảm tạ 3D'
const description =
  'Chạm vào chiếc giỏ mây cảm tạ giữa nhà kính gốm sứ ngập nắng: thả ngôi sao biết ơn, rút phong thư ký ức, tưới vườn hoa ba tầng và thả đèn trời đêm sao.'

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
