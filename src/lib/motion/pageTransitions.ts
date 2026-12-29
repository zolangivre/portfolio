/**
 * The view transition types a link can carry (`transitionTypes`) and what
 * each part of a page does with them. The animations are in globals.css.
 *
 * - `nav-back` / `nav-forward`: previous / next in a series (AdjacentNav);
 * - `section-back` / `section-forward`: between the home page and the lists,
 *   and from one list to the other;
 * - `page-back`: from a project or journal entry back to where its card is.
 */
export const SECTION_BACK = ['section-back']
export const SECTION_FORWARD = ['section-forward']
export const PAGE_BACK = ['page-back']

/** The page slides the way you're going; without a type, only the usual fade. */
export const PAGE_SLIDE = {
  'nav-back': 'nav-back',
  'nav-forward': 'nav-forward',
  'page-back': 'nav-back',
  'section-back': 'nav-back',
  'section-forward': 'nav-forward',
  default: 'none',
}

/**
 * A card's image or device travels to its page and back. Not between the home
 * page and a list: both have the same cards, and every one of them would fly
 * across the title of the page opening.
 */
export const MEDIA_SHARE = {
  'section-back': 'none',
  'section-forward': 'none',
  default: 'media-morph',
}
