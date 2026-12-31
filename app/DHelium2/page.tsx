import CelestialObservatory from '@landingpage/app/DHelium2/CelestialObservatory'
import { DEFAULT_APP_URL } from '@landingpage/app/DHelium2/constants'
export { metadata } from '@landingpage/app/DHelium2/meta'

const Page = () => {
  return <CelestialObservatory home={process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL} />
}

export default Page
