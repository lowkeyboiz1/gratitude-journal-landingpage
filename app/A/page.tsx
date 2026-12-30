import Night from './Night'
export { metadata } from './meta'

export default function Page() {
  return <Night home={process.env.NEXT_PUBLIC_APP_URL || 'https://gratimemo.app'} original='/' />
}
