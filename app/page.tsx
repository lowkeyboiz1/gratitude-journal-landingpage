import LandingPage from './LandingPage'
export { metadata } from './metadata'
export default function Page() {
  return <LandingPage appUrl={process.env.NEXT_PUBLIC_APP_URL || 'https://gratimemo.app'} />
}
