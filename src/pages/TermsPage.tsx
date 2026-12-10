import { TERMS } from '../content/legal'
import { LegalPage } from './legal/LegalPage'

/** Terms: what to expect from the site. A draft, see the note on the page. */
export function TermsPage() {
  return <LegalPage page={TERMS} />
}
