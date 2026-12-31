import SkyBalloonStory from '@landingpage/app/DHelium5/SkyBalloonStory'
import { DEFAULT_APP_URL } from '@landingpage/app/DHelium5/constants'
export { metadata } from '@landingpage/app/DHelium5/meta'

const Page = () => {
  return <SkyBalloonStory home={process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL} />
}

export default Page
