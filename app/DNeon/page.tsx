import DNeonGarden from './DNeonGarden'
export { metadata } from './meta'

const Page = () => {
  return <DNeonGarden home={process.env.NEXT_PUBLIC_APP_URL || 'https://gratimemo.app'} original='/' />
}

export default Page
