import { SafeImage } from '@/components/ui/SafeImage'
import type { Dictionary } from '@/lib/i18n/dictionary'
import { getImageSrc } from '@/lib/media'
import type { Experience } from '@/payload-types'

type ExperienceProductsProps = {
  dictionary: Dictionary
  products: Experience['products']
}

const LOGO_PX = 44

/**
 * The products an experience was spent on, under its company and outside the
 * folded description: the store links are the proof, they shouldn't take a
 * click to find. The tiles themselves aren't links, so they don't react to
 * the pointer.
 */
export function ExperienceProducts({ dictionary, products }: ExperienceProductsProps) {
  if (!products?.length) {
    return null
  }

  const { appStoreLabel, googlePlayLabel, productsAriaLabel, productSiteLabel } =
    dictionary.experience

  return (
    // grid-cols-1 rather than no columns at all: an automatic column grows to
    // fit a long unbroken name, and the tiles spill out of the card. The role
    // is for Safari, which drops a list's name along with its bullets.
    <ul
      aria-label={productsAriaLabel}
      className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3"
      role="list"
    >
      {products.map((product, index) => {
        const logoUrl = getImageSrc(product.logo)
        const links = [
          { href: product.appStore, label: appStoreLabel },
          { href: product.googlePlay, label: googlePlayLabel },
          { href: product.website, label: productSiteLabel },
        ].filter((link) => link.href)
        // A draft in preview may not have its name yet. Spread, so that an
        // emoji or an accented letter isn't cut in half.
        const [initial = ''] = [...(product.name ?? '').trim()]
        const initialTile = (
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-tile bg-accent-soft font-display text-xl font-bold text-accent-ink"
          >
            {initial.toUpperCase()}
          </span>
        )

        return (
          <li
            className="flex items-start gap-3 rounded-tile border border-border bg-surface p-4"
            key={product.id ?? index}
          >
            {logoUrl ? (
              <SafeImage
                alt=""
                className="h-11 w-11 shrink-0 rounded-tile object-cover"
                fallback={initialTile}
                height={LOGO_PX}
                src={logoUrl}
                width={LOGO_PX}
              />
            ) : (
              initialTile
            )}
            <div className="min-w-0 flex-1 wrap-break-word">
              <h4 className="mb-1">{product.name}</h4>
              <p className="mb-0 text-sm text-fg-muted">{product.summary}</p>
              {links.length > 0 ? (
                // .link-underline grows 12px above and below a link for the
                // finger: rows that wrap need both, or one covers the other.
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 pointer-coarse:gap-y-6">
                  {links.map(({ href, label }) => (
                    <a
                      className="link-underline text-sm font-medium text-fg transition hover:text-accent"
                      href={href ?? undefined}
                      key={label}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {label}
                      <span className="sr-only"> {product.name}</span>
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
