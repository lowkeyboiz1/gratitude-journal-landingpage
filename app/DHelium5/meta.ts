import { metadata as base } from '@landingpage/app/metadata'

const title = 'Grati Memo · Khinh Khí Cầu Cảm Tạ 3D'
const description =
  'Chạm vào chiếc giỏ mây cảm tạ treo dưới khinh khí cầu lụa và đồng thau giữa biển mây ánh sáng: thả ngôi sao biết ơn, đổi bầu trời tâm trạng, mở bưu thiếp ký ức và thả đèn trời dưới cực quang đêm sao.'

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
