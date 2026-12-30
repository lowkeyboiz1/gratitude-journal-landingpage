import AirMail from './AirMail'
export { metadata } from './meta'

export default function Page() {
  return <AirMail home={process.env.NEXT_PUBLIC_APP_URL || 'https://gratimemo.app'} original='/' />
}
