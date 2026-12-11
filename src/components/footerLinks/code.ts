import { REPO_URL } from '../../site'
import type { FooterLink } from '../footerData'

// The one footer link that leaves the site: the project's code on GitHub.
const link: FooterLink = { group: 'takePart', order: 30, label: 'Code on GitHub', to: REPO_URL }

export default link
