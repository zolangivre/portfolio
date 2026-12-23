import type { CollectionConfig } from 'payload'

import { invertLogoInDarkModeField, validateOptionalUrl } from '@/fields/shared'
import {
  revalidateCollectionAfterChange,
  revalidateCollectionAfterDelete,
} from '@/hooks/revalidateSite'
import { mcpCannotTrash } from '@/hooks/mcpWritesAreDrafts'
import { readUntrashedOrAuthenticated } from '@/lib/access'
import { adminGroups } from '@/lib/adminLabels'

export const Skills: CollectionConfig = {
  slug: 'skills',
  trash: true,
  labels: {
    singular: 'Compétence',
    plural: 'Compétences',
  },
  admin: {
    groupBy: true,
    group: adminGroups.taxonomy,
    description: 'Compétences regroupées par catégorie, affichées dans la section compétences.',
    defaultColumns: ['logo', 'name', 'category', 'featured', 'url'],
    useAsTitle: 'name',
  },
  access: {
    read: readUntrashedOrAuthenticated,
  },
  hooks: {
    beforeOperation: [mcpCannotTrash],
    afterChange: [revalidateCollectionAfterChange],
    afterDelete: [revalidateCollectionAfterDelete],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      maxLength: 32,
      label: 'Nom',
      required: true,
    },
    {
      name: 'category',
      type: 'relationship',
      label: 'Catégorie',
      relationTo: 'categories',
      required: true,
      filterOptions: {
        group: { equals: 'tech' },
      },
    },
    {
      name: 'featured',
      type: 'checkbox',
      label: 'Compétence principale',
      defaultValue: false,
      admin: {
        description:
          'Mise en avant dans la section, sauf avec l’affichage « Tuiles par catégorie ». Choisissez-en 6 à 8.',
      },
    },
    {
      name: 'url',
      type: 'text',
      label: 'Lien',
      admin: {
        description:
          'Lien facultatif vers la documentation ou le site officiel. Rend toute la carte cliquable.',
      },
      validate: validateOptionalUrl,
    },
    {
      name: 'logo',
      type: 'upload',
      label: 'Logo',
      relationTo: 'media',
    },
    invertLogoInDarkModeField(),
  ],
  timestamps: true,
}
