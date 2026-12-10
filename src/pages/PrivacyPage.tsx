import { PRIVACY } from '../content/legal'
import { LegalPage } from './legal/LegalPage'

/** Privacy: what the site keeps in the browser and what it counts. A draft, see the note on the page. */
export function PrivacyPage() {
  return <LegalPage page={PRIVACY} />
}
