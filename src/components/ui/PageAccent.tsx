import { buildThemeStyle } from '@/lib/theme/palette'

/**
 * Gives one page its own accent, over the site's: the same `:root` rules as the
 * layout's <style>, later in the document, so they win. Nothing without a
 * colour.
 *
 * No `href` or `precedence`: React would hoist the tag into <head> and leave it
 * there, and the next page would keep this one's colour. Beside
 * <PageTransition>, not inside: a <ViewTransition> names its direct children.
 */
export function PageAccent({ color }: { color?: string | null }) {
  return color ? <style dangerouslySetInnerHTML={{ __html: buildThemeStyle(color, null) }} /> : null
}
