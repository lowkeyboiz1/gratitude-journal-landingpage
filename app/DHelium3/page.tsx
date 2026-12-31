import ConservatoryStory from '@landingpage/app/DHelium3/ConservatoryStory'
import { DEFAULT_APP_URL } from '@landingpage/app/DHelium3/constants'
export { metadata } from '@landingpage/app/DHelium3/meta'

const Page = () => {
  return <ConservatoryStory home={process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL} />
}

export default Page
