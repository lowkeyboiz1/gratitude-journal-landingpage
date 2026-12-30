import BasketStory from './BasketStory'
export { metadata } from './meta'

const Page = () => {
  return <BasketStory home={process.env.NEXT_PUBLIC_APP_URL || 'https://gratimemo.app'} original='/' />
}

export default Page
