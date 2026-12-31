import Helium4Sanctuary from '@landingpage/app/DHelium4/Helium4Sanctuary'
import { DEFAULT_APP_URL } from '@landingpage/app/DHelium4/constants'
export { metadata } from '@landingpage/app/DHelium4/meta'

const Page = () => {
  return <Helium4Sanctuary home={process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL} />
}

export default Page
