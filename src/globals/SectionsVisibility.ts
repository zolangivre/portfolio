import type { CheckboxField, GlobalConfig } from 'payload'

import { draftVersions, GLOBAL_SCHEDULE_HINT, hideUnpublishButton } from '@/collections/drafts'
import { mcpGlobalWritesAreDrafts } from '@/hooks/mcpWritesAreDrafts'
import { revalidateGlobalAfterChange } from '@/hooks/revalidateSite'
import { readPublishedOrAuthenticated } from '@/lib/access'
import { adminGroups, sectionLabels } from '@/lib/adminLabels'
import { DEFAULT_HOME_ORDER } from '@/lib/homeOrder'

const sectionField = (name: keyof typeof sectionLabels): CheckboxField => ({
  name,
  type: 'checkbox',
  label: sectionLabels[name],
  defaultValue: true,
  admin: {
    description: `Affiche ou masque la section ${sectionLabels[name]} sur tout le site.`,
  },
})

export const SectionsVisibility: GlobalConfig = {
  slug: 'sections-visibility',
  label: 'Ordre et visibilité des sections',
  admin: {
    group: adminGroups.site,
    description:
      'Choisissez l’ordre des sections sur la page d’accueil, et celles affichées sur le site. Une section désactivée disparaît de la page d’accueil, de la navigation et, pour le journal, de ses pages dédiées.' +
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
      name: 'homeOrder',
      type: 'select',
      label: 'Ordre sur la page d’accueil',
      defaultValue: [...DEFAULT_HOME_ORDER],
      hasMany: true,
      options: DEFAULT_HOME_ORDER.map((value) => ({ label: sectionLabels[value], value })),
      admin: {
        description:
          'Glissez les étiquettes. La bannière reste toujours en haut. Une section retirée de la liste passe à la fin : pour la masquer, décochez-la plus bas.',
        isClearable: false,
        isSortable: true,
      },
    },
    sectionField('hero'),
    sectionField('about'),
    sectionField('projects'),
    sectionField('experience'),
    sectionField('education'),
    sectionField('skills'),
    sectionField('testimonials'),
    sectionField('contact'),
    sectionField('journal'),
  ],
}
