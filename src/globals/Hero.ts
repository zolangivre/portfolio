import type { GlobalConfig } from 'payload'

import { draftVersions, GLOBAL_SCHEDULE_HINT, hideUnpublishButton } from '@/collections/drafts'
import { mcpGlobalWritesAreDrafts } from '@/hooks/mcpWritesAreDrafts'
import { revalidateGlobalAfterChange } from '@/hooks/revalidateSite'
import { readPublishedOrAuthenticated } from '@/lib/access'
import { adminGroups } from '@/lib/adminLabels'

export const Hero: GlobalConfig = {
  slug: 'hero',
  label: 'Bannière (hero)',
  admin: {
    group: adminGroups.content,
    description: 'La bannière d’accueil, en haut de la page d’accueil.' + GLOBAL_SCHEDULE_HINT,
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
      name: 'availability',
      type: 'group',
      label: 'Disponibilité',
      admin: {
        description:
          'Badge affiché au-dessus du titre et dans la carte de la section contact, pour signaler aux recruteurs que vous êtes disponible. Décochez-le une fois en poste.',
      },
      fields: [
        {
          name: 'enabled',
          type: 'checkbox',
          label: 'Afficher le badge',
          defaultValue: false,
        },
        {
          name: 'label',
          type: 'text',
          maxLength: 90,
          label: 'Texte',
          localized: true,
          admin: {
            description:
              'Ex. « Disponible pour un CDI full-stack dès janvier 2027 · Montpellier / remote ».',
          },
        },
      ],
    },
    {
      name: 'eyebrow',
      type: 'text',
      maxLength: 90,
      label: 'Surtitre / rôle',
      localized: true,
      defaultValue: 'Full-stack developer',
    },
    {
      name: 'title',
      type: 'text',
      maxLength: 60,
      label: 'Titre',
      required: true,
      localized: true,
      defaultValue: 'Building polished digital products with calm, modern engineering.',
    },
    {
      name: 'description',
      type: 'richText',
      label: 'Description',
      localized: true,
    },
    {
      name: 'highlights',
      type: 'array',
      label: 'Points forts',
      labels: {
        singular: 'Point fort',
        plural: 'Points forts',
      },
      localized: true,
      fields: [
        {
          name: 'value',
          type: 'text',
          maxLength: 60,
          label: 'Texte',
          required: true,
        },
      ],
    },
    {
      name: 'primaryCta',
      type: 'group',
      label: 'Bouton d’action principal',
      fields: [
        {
          name: 'label',
          type: 'text',
          maxLength: 40,
          label: 'Libellé',
          localized: true,
          defaultValue: 'View projects',
        },
        {
          name: 'href',
          type: 'text',
          label: 'Lien',
          defaultValue: '#projects',
        },
      ],
    },
    {
      name: 'secondaryCta',
      type: 'group',
      label: 'Bouton d’action secondaire',
      fields: [
        {
          name: 'label',
          type: 'text',
          maxLength: 40,
          label: 'Libellé',
          localized: true,
          defaultValue: 'Let’s talk',
        },
        {
          name: 'href',
          type: 'text',
          label: 'Lien',
          defaultValue: '#contact',
        },
      ],
    },
    {
      name: 'resumeCta',
      type: 'group',
      label: 'Bouton CV',
      admin: {
        description:
          'Ajoutez un fichier par langue. Le bouton n’apparaît que lorsqu’un fichier est défini pour la langue affichée, et pointe directement dessus. Il s’affiche aussi dans la carte de la section contact.',
      },
      fields: [
        {
          name: 'label',
          type: 'text',
          maxLength: 40,
          label: 'Libellé',
          localized: true,
          defaultValue: 'Download CV',
        },
        {
          name: 'file',
          type: 'upload',
          relationTo: 'media',
          localized: true,
          label: 'Fichier CV',
        },
      ],
    },
  ],
}
