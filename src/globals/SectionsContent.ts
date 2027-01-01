import type { Field, GlobalConfig } from 'payload'

import { draftVersions, GLOBAL_SCHEDULE_HINT, hideUnpublishButton } from '@/collections/drafts'
import { mcpGlobalWritesAreDrafts } from '@/hooks/mcpWritesAreDrafts'
import { revalidateGlobalAfterChange } from '@/hooks/revalidateSite'
import { readPublishedOrAuthenticated } from '@/lib/access'
import { adminGroups, sectionLabels } from '@/lib/adminLabels'
import { textToLexicalParagraphs } from '@/lib/richText'

const sectionIntroFields = ({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}): Field[] => [
  {
    name: 'eyebrow',
    type: 'text',
    label: 'Surtitre',
    localized: true,
    defaultValue: eyebrow,
  },
  {
    name: 'title',
    type: 'text',
    label: 'Titre',
    required: true,
    localized: true,
    defaultValue: title,
  },
  {
    name: 'description',
    type: 'richText',
    label: 'Description',
    localized: true,
    defaultValue: textToLexicalParagraphs(description),
  },
]

export const SectionsContent: GlobalConfig = {
  slug: 'sections-content',
  label: 'Contenu des sections',
  admin: {
    group: adminGroups.content,
    description:
      'Surtitre, titre et description affichés au-dessus des sections Projets, Expériences, Formations, Compétences, Témoignages et Journal, et en haut de la page de tous les projets.' +
      GLOBAL_SCHEDULE_HINT,
    components: hideUnpublishButton(),
  },
  versions: draftVersions(),
  access: {
    read: readPublishedOrAuthenticated,
  },
  hooks: {
    beforeOperation: [mcpGlobalWritesAreDrafts],
    afterChange: [revalidateGlobalAfterChange],
  },
  fields: [
    {
      name: 'projects',
      type: 'group',
      label: sectionLabels.projects,
      fields: [
        {
          name: 'layout',
          type: 'select',
          label: 'Affichage',
          defaultValue: 'large',
          options: [
            {
              label: 'Grandes cartes, une par ligne (l’affichage normal)',
              value: 'large',
            },
            {
              label: 'Grille, trois cartes par ligne',
              value: 'grid',
            },
          ],
          admin: {
            description:
              'Les projets « Mis en avant », ou les trois premiers si aucun n’est coché. Sans projet coché, c’est toujours la grille. Sur téléphone, les cartes se font défiler.',
          },
        },
        ...sectionIntroFields({
          eyebrow: 'Selected work',
          title: 'Projects',
          description:
            'Selected work shaped for fast-moving products, thoughtful UX, and reliable engineering.',
        }),
      ],
    },
    {
      name: 'projectsPage',
      type: 'group',
      label: 'Page de tous les projets',
      admin: {
        description:
          'En-tête de la page /projects. Un champ vide garde le texte par défaut du site. Remplissez les deux langues : vide en anglais, il reprend le français.',
      },
      // Not `sectionIntroFields`: its English default values would show on /fr
      // until the global is first saved. Empty, the dictionary answers.
      fields: [
        {
          name: 'eyebrow',
          type: 'text',
          label: 'Surtitre',
          localized: true,
          maxLength: 40,
        },
        {
          name: 'title',
          type: 'text',
          label: 'Titre',
          localized: true,
          maxLength: 60,
        },
        {
          // Plain text: it is also the page's description for search engines.
          name: 'description',
          type: 'textarea',
          label: 'Description',
          localized: true,
          maxLength: 200,
        },
      ],
    },
    {
      name: 'experience',
      type: 'group',
      label: sectionLabels.experience,
      fields: sectionIntroFields({
        eyebrow: 'Background',
        title: 'Experience',
        description:
          'A track record of building product experiences with strong technical ownership.',
      }),
    },
    {
      name: 'education',
      type: 'group',
      label: sectionLabels.education,
      fields: sectionIntroFields({
        eyebrow: 'Education',
        title: 'Education',
        description: 'Academic background and continuing learning paths managed from Payload CMS.',
      }),
    },
    {
      name: 'skills',
      type: 'group',
      label: sectionLabels.skills,
      fields: [
        {
          name: 'layout',
          type: 'select',
          label: 'Affichage',
          defaultValue: 'classic',
          options: [
            {
              label: 'Tuiles par catégorie (l’affichage normal)',
              value: 'classic',
            },
            {
              label: 'Principales en grand, le reste en pastilles',
              value: 'featured',
            },
            {
              label: 'Tatami (des galets qui tombent, à attraper et à lancer)',
              value: 'tatami',
            },
            {
              label: 'Constellation (des bulles reliées aux projets)',
              value: 'constellation',
            },
            {
              label: 'Paquet de cartes (les principales, à faire défiler)',
              value: 'cards',
            },
          ],
          admin: {
            description:
              'Tous sauf le premier mettent en avant les compétences cochées « Compétence principale » : cochez-en 6 à 8. Les animations sont automatiquement réduites pour les personnes qui le demandent.',
          },
        },
        ...sectionIntroFields({
          eyebrow: 'Capabilities',
          title: 'Skills',
          description:
            'A toolkit refined for modern product development across frontend, backend, and delivery.',
        }),
      ],
    },
    {
      name: 'testimonials',
      type: 'group',
      label: sectionLabels.testimonials,
      fields: sectionIntroFields({
        eyebrow: 'Testimonials',
        title: 'What people say',
        description: "Feedback from people I've worked with on shipped products.",
      }),
    },
    {
      name: 'journal',
      type: 'group',
      label: sectionLabels.journal,
      fields: sectionIntroFields({
        eyebrow: 'Beyond code',
        title: 'Journal',
        description: 'Travel, sport, achievements, and milestones — another side of the journey.',
      }),
    },
  ],
}
