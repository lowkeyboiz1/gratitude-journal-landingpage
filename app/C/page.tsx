import GardenBasket from './GardenBasket'
export { metadata } from './meta'

const Page = () => {
  return <GardenBasket home={process.env.NEXT_PUBLIC_APP_URL || 'https://gratimemo.app'} original='/' />
}

export default Page
