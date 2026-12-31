import HeliumWorld from './HeliumWorld'
export { metadata } from './meta'

const Page = () => {
  return <HeliumWorld home={process.env.NEXT_PUBLIC_APP_URL || 'https://gratimemo.app'} original='/' />
}

export default Page
