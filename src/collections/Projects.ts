import type { CollectionConfig } from 'payload'

import { mcpWritesAreDrafts } from '@/hooks/mcpWritesAreDrafts'
import { prependToOrder, syncDraftOrder } from '@/hooks/prependToOrder'
import { redirectOldSlug, rememberLiveSlug } from '@/hooks/redirectOldSlug'
import {
  rememberLiveState,
  revalidateCollectionAfterChange,
  revalidateCollectionAfterDelete,
} from '@/hooks/revalidateSite'
import { pageColorField, validateUrl } from '@/fields/shared'
import { readPublishedUntrashedOrAuthenticated } from '@/lib/access'
import { adminGroups } from '@/lib/adminLabels'

import { draftVersions, SCHEDULE_HINT } from './drafts'

// Both mockup uploads only mean anything once a frame is chosen. The first
// half of the check is not redundant: on a brand-new doc `mockupFrame` is
// still undefined, and `undefined !== 'none'` would reveal them.
const hasMockupFrame = (data: { mockupFrame?: string | null } | undefined) =>
  Boolean(data?.mockupFrame && data.mockupFrame !== 'none')

export const Projects: CollectionConfig = {
  slug: 'projects',
  trash: true,
  labels: {
    singular: 'Projet',
    plural: 'Projets',
  },
  admin: {
    groupBy: true,
    group: adminGroups.portfolio,
    description:
      'Projets du portfolio affichés dans la section projets. Glissez-déposez les lignes pour choisir leur ordre sur le site.' +
      SCHEDULE_HINT,
    defaultColumns: [
      'coverImage',
      'title',
      'status',
      'technologies',
      'category',
      '_status',
      'featured',
      'year',
    ],
    useAsTitle: 'title',
  },
  orderable: true,
  versions: draftVersions(),
  access: {
    read: readPublishedUntrashedOrAuthenticated,
  },
  hooks: {
    beforeOperation: [mcpWritesAreDrafts],
    beforeChange: [prependToOrder, rememberLiveState, rememberLiveSlug],
    afterChange: [syncDraftOrder, redirectOldSlug, revalidateCollectionAfterChange],
    afterDelete: [revalidateCollectionAfterDelete],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      maxLength: 60,
      label: 'Titre',
      required: true,
      localized: true,
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Identifiant (slug)',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'shortDescription',
      type: 'textarea',
      maxLength: 280,
      label: 'Description courte',
      required: true,
      localized: true,
    },
    {
      name: 'description',
      type: 'richText',
      label: 'Description',
      required: true,
      localized: true,
    },
    {
      name: 'coverImage',
      type: 'upload',
      label: 'Image de couverture',
      relationTo: 'media',
    },
    {
      name: 'coverImageDark',
      type: 'upload',
      label: 'Image de couverture (mode sombre)',
      relationTo: 'media',
      admin: {
        description:
          'Variante facultative de l’image de couverture pour le mode sombre. Elle remplace l’image de couverture quand le site est en mode sombre.',
      },
    },
    {
      name: 'mockupFrame',
      type: 'select',
      label: 'Cadre de présentation',
      defaultValue: 'none',
      options: [
        { label: 'Aucun (image de couverture)', value: 'none' },
        { label: 'iPhone (application mobile)', value: 'phone' },
        { label: 'MacBook (site web)', value: 'desktop' },
        { label: 'Image déjà en mockup (sans cadre)', value: 'custom' },
      ],
      admin: {
        description:
          'En haut de la page du projet, affiche la capture ci-dessous dans un cadre d’appareil à la place de l’image de couverture. Les cartes continuent d’utiliser l’image de couverture (le logo).',
      },
    },
    {
      name: 'mockupImage',
      type: 'upload',
      label: 'Capture ou vidéo à afficher',
      // Polymorphic so one field still accepts either kind, even though the
      // two live in separate collections for upload-size reasons (see
      // collections/Videos.ts). The admin shows a collection picker; the
      // stored value becomes { relationTo, value } rather than a bare doc.
      relationTo: ['media', 'videos'],
      admin: {
        condition: (data) => hasMockupFrame(data),
        description:
          'Image ou vidéo affichée dans le cadre — une vidéo est lue en boucle, sans son. Idéalement au format de l’appareil : vertical (9:19,5) pour l’iPhone, 16:10 pour le MacBook. Avec « Image déjà en mockup », déposez plutôt le montage terminé, de préférence en PNG sur fond transparent. Sans fichier, l’image de couverture est affichée comme avant.',
      },
    },
    {
      name: 'mockupImageDark',
      type: 'upload',
      label: 'Capture ou vidéo (mode sombre)',
      relationTo: ['media', 'videos'],
      admin: {
        condition: (data) => hasMockupFrame(data),
        description:
          'Variante facultative pour le mode sombre, si l’application ou le site a un thème sombre.',
      },
    },
    {
      name: 'gallery',
      type: 'relationship',
      label: 'Galerie',
      relationTo: ['media', 'videos'],
      hasMany: true,
    },
    {
      name: 'technologies',
      type: 'relationship',
      label: 'Technologies',
      relationTo: 'technologies',
      hasMany: true,
    },
    {
      name: 'githubUrl',
      type: 'text',
      label: 'Lien GitHub',
      admin: {
        placeholder: 'https://github.com/username/project',
      },
    },
    {
      name: 'liveUrl',
      type: 'text',
      label: 'Lien en ligne',
      admin: {
        placeholder: 'https://example.com',
      },
    },
    {
      name: 'links',
      type: 'array',
      label: 'Autres liens',
      labels: {
        singular: 'Lien',
        plural: 'Liens',
      },
      maxRows: 4,
      admin: {
        description:
          'App Store, Google Play, Figma, vidéo de démo… Affichés sur la page du projet, à côté du site et de GitHub.',
      },
      fields: [
        {
          name: 'label',
          type: 'text',
          maxLength: 30,
          label: 'Libellé',
          required: true,
          localized: true,
          admin: {
            description:
              'Sans flèche, elle est ajoutée. Remplissez les deux langues : un libellé vide en anglais reprend le français.',
          },
        },
        {
          name: 'url',
          type: 'text',
          label: 'Lien',
          required: true,
          validate: validateUrl,
        },
      ],
    },
    {
      name: 'featured',
      type: 'checkbox',
      label: 'Mis en avant',
      defaultValue: false,
      index: true,
      admin: {
        description:
          'Affiché en grand sur l’accueil et en premier sur la page Projets. Si aucun projet n’est coché, l’accueil montre les trois premiers.',
      },
    },
    {
      name: 'year',
      type: 'number',
      label: 'Année',
      admin: {
        step: 1,
      },
    },
    {
      name: 'status',
      type: 'select',
      label: 'État du projet',
      // Drafts add Payload's own `_status`, and the adapter snake-cases both
      // names to `status`: without its own name, this enum and the
      // draft/published one would both be `enum_projects_status`.
      enumName: 'enum_projects_project_status',
      options: [
        { label: 'En ligne', value: 'live' },
        { label: 'En cours', value: 'in-progress' },
        { label: 'Archivé', value: 'archived' },
      ],
      defaultValue: 'live',
    },
    {
      name: 'category',
      type: 'relationship',
      label: 'Catégorie',
      relationTo: 'categories',
      filterOptions: {
        group: { equals: 'project' },
      },
    },
    pageColorField(),
  ],
  timestamps: true,
}
