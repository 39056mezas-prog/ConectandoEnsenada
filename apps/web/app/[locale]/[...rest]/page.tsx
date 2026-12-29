import { notFound } from 'next/navigation'

/** Any address that does not exist gets our Spanish "not found" page instead of the framework's English one. */
export default function UnknownPage() {
  notFound()
}
