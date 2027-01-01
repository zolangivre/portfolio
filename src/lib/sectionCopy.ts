import type { Dictionary } from '@/lib/i18n/dictionary'
import { textToLexicalParagraphs, type LexicalContent } from '@/lib/richText'

export type SectionCopy = {
  eyebrow: string
  title: string
  description: LexicalContent
}

type SectionCopyFallback = {
  eyebrow: string
  title: string
  description: string
}

export function resolveSectionCopy(
  payloadGroup:
    | {
        eyebrow?: string | null
        title?: string | null
        description?: LexicalContent | null
      }
    | null
    | undefined,
  fallback: SectionCopyFallback,
): SectionCopy {
  return {
    eyebrow: payloadGroup?.eyebrow || fallback.eyebrow,
    title: payloadGroup?.title || fallback.title,
    description: payloadGroup?.description ?? textToLexicalParagraphs(fallback.description),
  }
}

export type ProjectsPageCopy = {
  eyebrow: string
  title: string
  description: string
}

/** The heading of /projects: each text left blank in the CMS keeps the dictionary's. */
export function resolveProjectsPageCopy(
  payloadGroup:
    | {
        eyebrow?: string | null
        title?: string | null
        description?: string | null
      }
    | null
    | undefined,
  fallback: Pick<Dictionary['projects'], 'pageDescription' | 'pageEyebrow' | 'pageTitle'>,
): ProjectsPageCopy {
  return {
    eyebrow: payloadGroup?.eyebrow?.trim() || fallback.pageEyebrow,
    title: payloadGroup?.title?.trim() || fallback.pageTitle,
    description: payloadGroup?.description?.trim() || fallback.pageDescription,
  }
}
