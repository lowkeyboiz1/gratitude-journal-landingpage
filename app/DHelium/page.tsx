import HeliumBasket from './HeliumBasket'
export { metadata } from './meta'

const Page = () => {
  return <HeliumBasket home={process.env.NEXT_PUBLIC_APP_URL || 'https://gratimemo.app'} original='/' />
}

export default Page
