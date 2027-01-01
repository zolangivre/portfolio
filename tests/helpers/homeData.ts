/**
 * Made-up homepage content for the Markdown builders (plan 043), in the shape
 * the page's queries return it.
 */
import type { HomeData } from '@/app/(frontend)/[locale]/HomeSections'
import { textToLexicalParagraphs } from '@/lib/richText'

export const siteUrl = 'https://site.test'

const rich = textToLexicalParagraphs

export const homeData = (overrides: Record<string, unknown> = {}): HomeData =>
  ({
    about: {
      title: 'Titre à propos',
      description: rich('Texte à propos.'),
    },
    contact: {
      title: 'Titre contact',
      description: rich('Texte contact.'),
      location: 'Lyon',
    },
    education: [
      {
        id: 1,
        school: { id: 1, name: 'École Bleue' },
        degree: 'Master Informatique',
        description: rich('Texte de formation.'),
        startDate: '2019-09-01T12:00:00.000Z',
        endDate: '2021-06-01T12:00:00.000Z',
      },
    ],
    experiences: [
      {
        id: 1,
        company: { id: 1, name: 'Entreprise Verte' },
        position: 'Développeur full-stack',
        description: rich('Texte d’expérience.'),
        technologies: [{ id: 1, name: 'Technologie Un' }],
        startDate: '2023-04-01T12:00:00.000Z',
        endDate: null,
      },
    ],
    hero: {
      title: 'Titre du hero',
      description: rich('Texte du hero.'),
      availability: { enabled: true, label: 'Disponible en mars' },
      resumeCta: {
        label: 'Télécharger mon CV',
        file: { id: 9, url: 'https://media.site.test/cv.pdf' },
      },
    },
    journal: [
      {
        id: 1,
        title: 'Entrée Népal',
        slug: 'nepal',
        shortDescription: 'Résumé du Népal.',
        category: { id: 3, name: 'Voyage' },
        date: '2026-01-15T12:00:00.000Z',
        content: rich('Corps de l’entrée.'),
      },
      {
        id: 2,
        title: 'Entrée Marathon',
        slug: 'marathon',
        shortDescription: 'Résumé du marathon.',
        category: { id: 4, name: 'Sport' },
        date: '2025-10-15T12:00:00.000Z',
        content: rich('Corps de l’autre entrée.'),
      },
    ],
    projects: [
      {
        id: 1,
        title: 'Projet Alpha',
        slug: 'alpha',
        shortDescription: 'Résumé alpha.',
        description: rich('Longue description alpha.'),
        technologies: [{ id: 1, name: 'Technologie Un' }],
      },
      {
        id: 2,
        title: 'Projet Beta',
        slug: 'beta',
        shortDescription: 'Résumé beta.',
        description: rich('Longue description beta.'),
      },
    ],
    sections: null,
    sectionsContent: {
      projects: { title: 'Titre projets', description: rich('Texte projets.') },
      experience: { title: 'Titre expérience', description: rich('Texte expérience.') },
      education: { title: 'Titre formation', description: rich('Texte formation.') },
      skills: { title: 'Titre compétences', description: rich('Texte compétences.') },
      journal: { title: 'Titre journal', description: rich('Texte journal.') },
      testimonials: { title: 'Titre témoignages', description: rich('Texte témoignages.') },
    },
    settings: {
      name: 'Camille Martin',
      profession: 'Ingénieure logiciel',
      contactEmail: 'camille@site.test',
      socialLinks: [
        { id: 'a', platform: 'github', url: 'https://github.com/camille' },
        { id: 'b', platform: 'linkedin', url: 'https://www.linkedin.com/in/camille' },
      ],
      seo: { defaultDescription: 'Camille développe des sites et des applications.' },
    },
    skills: [
      {
        id: 1,
        name: 'TypeScript',
        featured: true,
        category: { id: 1, name: 'Langages', _order: 'a0' },
      },
      {
        id: 2,
        name: 'Postgres',
        featured: true,
        category: { id: 2, name: 'Données', _order: 'a1' },
      },
      {
        id: 3,
        name: 'Docker',
        featured: false,
        category: { id: 2, name: 'Données', _order: 'a1' },
      },
    ],
    testimonials: [{ id: 1, author: 'Dominique Petit', quote: 'Un travail remarquable.' }],
    ...overrides,
  }) as unknown as HomeData

/** What an untouched database gives: no global saved, no document. */
export const emptyHomeData = (): HomeData => ({
  about: null,
  contact: null,
  education: [],
  experiences: [],
  hero: null,
  journal: [],
  projects: [],
  sections: null,
  sectionsContent: null,
  settings: null,
  skills: [],
  testimonials: [],
})

/** Every optional field left empty, as the database returns them: null or ''. */
export const blankHomeData = (): HomeData =>
  homeData({
    about: { title: '', description: null },
    contact: { title: '', description: null, location: '' },
    education: [
      {
        id: 1,
        school: 1,
        degree: 'Master Informatique',
        fieldOfStudy: null,
        location: null,
        description: null,
        startDate: '2019-09-01T12:00:00.000Z',
        endDate: null,
      },
    ],
    experiences: [
      {
        id: 1,
        company: 1,
        position: 'Développeur',
        employmentType: null,
        location: null,
        products: null,
        technologies: null,
        description: rich(''),
        startDate: '2023-04-01T12:00:00.000Z',
        endDate: null,
      },
    ],
    hero: {
      title: '',
      description: null,
      availability: { enabled: true, label: '  ' },
      resumeCta: { label: null, file: null },
    },
    journal: [],
    projects: [
      { id: 1, title: 'Projet Alpha', slug: 'alpha', shortDescription: '', technologies: null },
    ],
    sectionsContent: null,
    settings: {
      name: '',
      profession: null,
      contactEmail: null,
      socialLinks: null,
      seo: { defaultDescription: '' },
    },
    skills: [{ id: 1, name: 'TypeScript', featured: null, category: 1 }],
    testimonials: [{ id: 1, author: 'Dominique', role: null, company: null, quote: 'Bien.' }],
  })
