import type { Locale } from '../locale'

import { routeErrorCopy } from './routeErrorCopy'

export interface Dictionary {
  nav: {
    primaryLabel: string
    footerLabel: string
    languageSwitcherLabel: string
    themeToggleLabel: string
    lightLabel: string
    darkLabel: string
    skipToContent: string
    journalLabel: string
    openMenuLabel: string
    closeMenuLabel: string
    sectionIndexLabel: string
    /** The back link of a page opened from the homepage, and of the lists. */
    backHomeLabel: string
  }
  hero: {
    /** Shown only while neither the hero title nor the site name is set. */
    fallbackTitle: string
  }
  about: {
    eyebrow: string
    /** Shown only while the About title is empty in Payload. */
    fallbackTitle: string
    /** The dots under the swipeable About cards on phones. */
    shelfNavLabel: string
  }
  projects: {
    eyebrow: string
    title: string
    description: string
    emptyState: string
    featuredBadge: string
    githubLabel: string
    liveLabel: string
    technologiesAriaLabelSuffix: string
    fallbackDescription: string
    statusLabels: Record<string, string>
    viewDetailsLabel: string
    galleryAriaLabelSuffix: string
    backLabel: string
    adjacentNavAriaLabel: string
    previousProjectLabel: string
    nextProjectLabel: string
    /** The dots under the swipeable row of projects on phones. */
    shelfNavLabel: string
    /** The homepage section's button to /projects. */
    viewAllLabel: string
    /** The /projects page's heading, for each text the CMS leaves empty. */
    pageEyebrow: string
    pageTitle: string
    pageDescription: string
    allCategoriesLabel: string
    filterAriaLabel: string
    countSuffix: string
  }
  experience: {
    eyebrow: string
    title: string
    description: string
    emptyState: string
    present: string
    fallbackCompany: string
    /** The disclosure that folds a timeline entry's details on phones. */
    showDetailsLabel: string
    hideDetailsLabel: string
    /** Names the list of products under an experience's company. */
    productsAriaLabel: string
    /** Links of a product; its name follows, for screen readers only. */
    appStoreLabel: string
    googlePlayLabel: string
    productSiteLabel: string
  }
  education: {
    eyebrow: string
    title: string
    description: string
    emptyState: string
    fallbackSchool: string
  }
  skills: {
    eyebrow: string
    title: string
    description: string
    /** Above the featured skills, before the others by category. */
    featuredTitle: string
    /** Before the projects a skill was used in: "Used in Alpha, Beta". */
    usedInLabel: string
    /** Under each moving layout: what the visitor can do with it. */
    tatamiHint: string
    constellationHint: string
    cardsHint: string
    allCategoriesLabel: string
    filterAriaLabel: string
    projectsLabel: string
    previousCardLabel: string
    nextCardLabel: string
    emptyState: string
    visitAriaLabelSuffix: string
    /** The dots under the swipeable skill categories on phones. */
    shelfNavLabel: string
  }
  testimonials: {
    eyebrow: string
    title: string
    description: string
    emptyState: string
    /** The toggle under a quote too long to show in full. */
    readMoreLabel: string
    readLessLabel: string
    /** Wrap a quote: « » with non-breaking spaces in French, “ ” in English. */
    openQuote: string
    closeQuote: string
  }
  contact: {
    eyebrow: string
    /** Shown only while the Contact title / success message are empty in Payload. */
    fallbackTitle: string
    fallbackSuccessMessage: string
    reachOut: string
    formNameLabel: string
    formEmailLabel: string
    formMessageLabel: string
    formNamePlaceholder: string
    formEmailPlaceholder: string
    formMessagePlaceholder: string
    submitLabel: string
    sendingLabel: string
    /** The copy button beside the contact email. */
    copiedLabel: string
    copyFailedLabel: string
    copyEmailAriaLabel: string
    /** Read before the city by screen readers, in place of the pin. */
    locationLabel: string
    errors: Record<string, string>
    /** Shown under a field as soon as the visitor leaves it invalid. */
    fieldErrors: {
      name: string
      email: string
      emailFormat: string
      message: string
    }
  }
  journal: {
    eyebrow: string
    title: string
    description: string
    emptyState: string
    featuredBadge: string
    allCategoriesLabel: string
    filterAriaLabel: string
    countSuffix: string
    readMoreLabel: string
    backLabel: string
    adjacentNavAriaLabel: string
    previousEntryLabel: string
    nextEntryLabel: string
    tagsAriaLabel: string
    /** "{minutes}" is replaced by the estimate. */
    readingTime: string
    /** The homepage preview's button to /journal. */
    viewAllLabel: string
    shelfNavLabel: string
  }
  lightbox: {
    closeLabel: string
    nextLabel: string
    previousLabel: string
    /** The lightbox dialog's accessible name. */
    dialogLabel: string
    galleryLabel: string
    /** aria-roledescription of the slide track and of each slide. */
    carouselRole: string
    slideRole: string
    /** Each slide's name; the lightbox replaces "{index}" and "{total}". */
    slideCounter: string
    zoomInLabel: string
    zoomOutLabel: string
  }
  video: {
    playLabel: string
    pauseLabel: string
  }
  /** The banner shown to an editor browsing the site in Draft Mode. */
  preview: {
    banner: string
    exit: string
  }
  /** The error boundary of a page (RouteError); also shown by global-error.tsx (see routeErrorCopy.ts). */
  routeError: {
    title: string
    description: string
    retry: string
  }
  /** The 404 page (RouteNotFound). */
  notFound: {
    title: string
    description: string
    home: string
    back: string
    hint: string
  }
  /** The Markdown served to AI agents (src/lib/markdown). */
  markdown: {
    technologiesLabel: string
    /** The link to the same page in the other language, in that language. */
    otherLocaleLabel: string
    sitemapLabel: string
    llmsLabel: string
  }
  /** Fallbacks while the CMS settings are empty. */
  meta: {
    defaultTitle: string
    defaultDescription: string
    /** In the header, while the site name is empty. */
    fallbackName: string
  }
}

const dictionaries: Record<Locale, Dictionary> = {
  fr: {
    nav: {
      primaryLabel: 'Navigation principale',
      footerLabel: 'Navigation de pied de page',
      languageSwitcherLabel: 'Changer de langue',
      themeToggleLabel: 'Changer de thème',
      lightLabel: 'Thème clair',
      darkLabel: 'Thème sombre',
      skipToContent: 'Aller au contenu principal',
      journalLabel: 'Journal',
      openMenuLabel: 'Ouvrir le menu',
      closeMenuLabel: 'Fermer le menu',
      sectionIndexLabel: 'Index des sections',
      backHomeLabel: '← Retour à l’accueil',
    },
    hero: {
      fallbackTitle: 'Des produits numériques soignés, construits avec calme et rigueur.',
    },
    about: {
      eyebrow: 'À propos',
      fallbackTitle: 'Concevoir des produits réfléchis, avec une vraie profondeur technique.',
      shelfNavLabel: 'Aller à un encadré',
    },
    projects: {
      eyebrow: 'Travaux sélectionnés',
      title: 'Projets',
      description:
        'Une sélection de projets pensés pour des produits rapides, une expérience utilisateur soignée et une ingénierie fiable.',
      emptyState: 'Aucun projet n’a encore été publié.',
      featuredBadge: 'À la une',
      githubLabel: 'GitHub ↗',
      liveLabel: 'Voir le site ↗',
      technologiesAriaLabelSuffix: 'technologies',
      fallbackDescription:
        'Un projet récent construit avec des choix produit et techniques réfléchis.',
      statusLabels: {
        live: 'En ligne',
        'in-progress': 'En cours',
        archived: 'Archivé',
      },
      viewDetailsLabel: 'Voir le projet →',
      galleryAriaLabelSuffix: 'galerie',
      backLabel: '← Retour aux projets',
      adjacentNavAriaLabel: 'Navigation entre les projets',
      previousProjectLabel: 'Projet précédent',
      nextProjectLabel: 'Projet suivant',
      shelfNavLabel: 'Aller à un projet',
      viewAllLabel: 'Voir tous les projets →',
      pageEyebrow: 'Réalisations',
      pageTitle: 'Tous les projets',
      pageDescription: 'Tous mes projets, des produits en ligne aux travaux archivés.',
      allCategoriesLabel: 'Tous',
      filterAriaLabel: 'Filtrer les projets par catégorie',
      countSuffix: 'projets',
    },
    experience: {
      eyebrow: 'Parcours',
      title: 'Expérience',
      description: 'Un parcours de construction de produits avec une forte implication technique.',
      emptyState: 'Aucune expérience n’a encore été publiée.',
      present: 'Aujourd’hui',
      fallbackCompany: 'Entreprise',
      showDetailsLabel: 'Voir le détail',
      hideDetailsLabel: 'Masquer le détail',
      productsAriaLabel: 'Produits sur lesquels j’ai travaillé',
      appStoreLabel: 'App Store ↗',
      googlePlayLabel: 'Google Play ↗',
      productSiteLabel: 'Site web ↗',
    },
    education: {
      eyebrow: 'Formation',
      title: 'Formation',
      description: 'Parcours académique et apprentissage continu, gérés depuis Payload CMS.',
      emptyState: 'Aucune formation n’a encore été publiée.',
      fallbackSchool: 'École',
    },
    skills: {
      eyebrow: 'Compétences',
      title: 'Compétences',
      description:
        'Une palette d’outils affûtée pour le développement produit moderne, du frontend au delivery.',
      featuredTitle: 'Mes technos principales',
      usedInLabel: 'Utilisé dans',
      tatamiHint: 'Attrapez un galet et lancez-le, ou choisissez une catégorie.',
      constellationHint:
        'Choisissez une compétence pour voir les projets où je l’ai utilisée, ou l’inverse.',
      cardsHint: 'Lancez la carte du dessus sur le côté pour voir la suivante.',
      allCategoriesLabel: 'Tout',
      filterAriaLabel: 'Choisir une catégorie',
      projectsLabel: 'Projets',
      previousCardLabel: 'Carte précédente',
      nextCardLabel: 'Carte suivante',
      emptyState: 'Aucune compétence n’a encore été publiée.',
      visitAriaLabelSuffix: '(ouvre un nouvel onglet)',
      shelfNavLabel: 'Aller à une catégorie',
    },
    testimonials: {
      eyebrow: 'Témoignages',
      title: 'Ce qu’on en dit',
      description: 'Retours de personnes avec qui j’ai collaboré sur des produits livrés.',
      emptyState: 'Aucun témoignage n’a encore été publié.',
      readMoreLabel: 'Lire la suite',
      readLessLabel: 'Réduire',
      openQuote: '«\u00a0',
      closeQuote: '\u00a0»',
    },
    contact: {
      eyebrow: 'Contact',
      fallbackTitle: 'Construisons quelque chose qui compte.',
      fallbackSuccessMessage: 'Merci pour votre message — je vous réponds très vite.',
      reachOut: 'Me contacter',
      formNameLabel: 'Nom',
      formEmailLabel: 'Email',
      formMessageLabel: 'Message',
      formNamePlaceholder: 'Votre nom…',
      formEmailPlaceholder: 'vous@exemple.com',
      formMessagePlaceholder: 'Votre message…',
      submitLabel: 'Envoyer',
      sendingLabel: 'Envoi en cours…',
      copiedLabel: 'Copié',
      copyFailedLabel: 'Copie impossible',
      copyEmailAriaLabel: 'Copier l’adresse email',
      locationLabel: 'Localisation',
      errors: {
        'missing-fields': 'Merci de renseigner tous les champs.',
        'invalid-email': 'Merci de saisir une adresse email valide.',
        'server-error': 'Une erreur est survenue. Merci de réessayer plus tard.',
        'rate-limited':
          'Beaucoup de messages arrivent en ce moment. Réessayez dans quelques minutes, ou écrivez-moi directement par email.',
        'sender-limited':
          'Vous m’avez déjà écrit plusieurs fois à l’instant. Réessayez dans quelques minutes, ou écrivez-moi directement par email.',
      },
      fieldErrors: {
        name: 'Merci d’indiquer votre nom.',
        email: 'Merci d’indiquer votre email.',
        emailFormat: 'Cette adresse email ne semble pas valide.',
        message: 'Merci d’écrire votre message.',
      },
    },
    journal: {
      eyebrow: 'En dehors du code',
      title: 'Journal',
      description:
        'Voyages, sport, accomplissements et moments marquants — une autre facette du parcours.',
      emptyState: 'Aucune entrée n’a encore été publiée.',
      featuredBadge: 'À la une',
      allCategoriesLabel: 'Tout',
      filterAriaLabel: 'Filtrer les entrées par catégorie',
      countSuffix: 'entrées',
      readMoreLabel: 'Lire l’article',
      backLabel: '← Retour au journal',
      adjacentNavAriaLabel: 'Navigation entre les entrées du journal',
      previousEntryLabel: 'Souvenir précédent',
      nextEntryLabel: 'Souvenir suivant',
      tagsAriaLabel: 'Étiquettes',
      readingTime: '{minutes} min de lecture',
      viewAllLabel: 'Voir tout le journal →',
      shelfNavLabel: 'Aller à une entrée',
    },
    lightbox: {
      closeLabel: 'Fermer',
      nextLabel: 'Image suivante',
      previousLabel: 'Image précédente',
      dialogLabel: 'Visionneuse d’images',
      galleryLabel: 'Galerie de photos',
      carouselRole: 'carrousel',
      slideRole: 'diapositive',
      slideCounter: '{index} sur {total}',
      zoomInLabel: 'Zoom avant',
      zoomOutLabel: 'Zoom arrière',
    },
    video: {
      playLabel: 'Lire la vidéo',
      pauseLabel: 'Mettre la vidéo en pause',
    },
    preview: {
      banner: 'Aperçu des brouillons',
      exit: 'Quitter l’aperçu',
    },
    routeError: routeErrorCopy.fr,
    notFound: {
      title: 'Cette page n’existe pas.',
      description:
        'Le lien est peut-être obsolète, ou la page a été dépubliée. Le reste du site est toujours là.',
      home: 'Retour à l’accueil',
      back: 'Voir les projets',
      hint: 'Psst… essayez de lancer les formes.',
    },
    markdown: {
      technologiesLabel: 'Technologies',
      otherLocaleLabel: 'In English',
      sitemapLabel: 'Plan du site',
      llmsLabel: 'Présentation pour les agents',
    },
    meta: {
      defaultTitle: 'Portfolio de développeur',
      defaultDescription: 'Portfolio d’un développeur, construit avec Payload CMS et Next.js.',
      fallbackName: 'Portfolio',
    },
  },
  en: {
    nav: {
      primaryLabel: 'Primary navigation',
      footerLabel: 'Footer navigation',
      languageSwitcherLabel: 'Switch language',
      themeToggleLabel: 'Switch theme',
      lightLabel: 'Light theme',
      darkLabel: 'Dark theme',
      skipToContent: 'Skip to main content',
      journalLabel: 'Journal',
      openMenuLabel: 'Open menu',
      closeMenuLabel: 'Close menu',
      sectionIndexLabel: 'Section index',
      backHomeLabel: '← Back to home',
    },
    hero: {
      fallbackTitle: 'Building polished digital products with calm, modern engineering.',
    },
    about: {
      eyebrow: 'About',
      fallbackTitle: 'Designing thoughtful products with engineering depth.',
      shelfNavLabel: 'Jump to a card',
    },
    projects: {
      eyebrow: 'Selected work',
      title: 'Projects',
      description:
        'Selected work shaped for fast-moving products, thoughtful UX, and reliable engineering.',
      emptyState: 'No projects have been published yet.',
      featuredBadge: 'Featured',
      githubLabel: 'GitHub ↗',
      liveLabel: 'Live demo ↗',
      technologiesAriaLabelSuffix: 'technologies',
      fallbackDescription:
        'A recent project built with thoughtful product and engineering decisions.',
      statusLabels: {
        live: 'Live',
        'in-progress': 'In progress',
        archived: 'Archived',
      },
      viewDetailsLabel: 'View project →',
      galleryAriaLabelSuffix: 'gallery',
      backLabel: '← Back to projects',
      adjacentNavAriaLabel: 'Project navigation',
      previousProjectLabel: 'Previous project',
      nextProjectLabel: 'Next project',
      shelfNavLabel: 'Jump to a project',
      viewAllLabel: 'See all projects →',
      pageEyebrow: 'Work',
      pageTitle: 'All projects',
      pageDescription: 'Everything I’ve built, from live products to archived work.',
      allCategoriesLabel: 'All',
      filterAriaLabel: 'Filter projects by category',
      countSuffix: 'projects',
    },
    experience: {
      eyebrow: 'Background',
      title: 'Experience',
      description:
        'A track record of building product experiences with strong technical ownership.',
      emptyState: 'No experience entries have been published yet.',
      present: 'Present',
      fallbackCompany: 'Company',
      showDetailsLabel: 'Show details',
      hideDetailsLabel: 'Hide details',
      productsAriaLabel: 'Products I worked on',
      appStoreLabel: 'App Store ↗',
      googlePlayLabel: 'Google Play ↗',
      productSiteLabel: 'Website ↗',
    },
    education: {
      eyebrow: 'Education',
      title: 'Education',
      description: 'Academic background and continuing learning paths managed from Payload CMS.',
      emptyState: 'No education entries have been published yet.',
      fallbackSchool: 'School',
    },
    skills: {
      eyebrow: 'Capabilities',
      title: 'Skills',
      description:
        'A toolkit refined for modern product development across frontend, backend, and delivery.',
      featuredTitle: 'My main stack',
      usedInLabel: 'Used in',
      tatamiHint: 'Grab a pebble and throw it, or pick a category.',
      constellationHint: 'Pick a skill to see the projects I used it in, or the other way round.',
      cardsHint: 'Flick the top card aside to see the next one.',
      allCategoriesLabel: 'All',
      filterAriaLabel: 'Pick a category',
      projectsLabel: 'Projects',
      previousCardLabel: 'Previous card',
      nextCardLabel: 'Next card',
      emptyState: 'No skills have been published yet.',
      visitAriaLabelSuffix: '(opens in a new tab)',
      shelfNavLabel: 'Jump to a category',
    },
    testimonials: {
      eyebrow: 'Testimonials',
      title: 'What people say',
      description: 'Feedback from people I’ve worked with on shipped products.',
      emptyState: 'No testimonials have been published yet.',
      readMoreLabel: 'Read more',
      readLessLabel: 'Show less',
      openQuote: '“',
      closeQuote: '”',
    },
    contact: {
      eyebrow: 'Contact',
      fallbackTitle: 'Let’s build something meaningful.',
      fallbackSuccessMessage: 'Thanks for reaching out — I’ll get back to you shortly.',
      reachOut: 'Reach out',
      formNameLabel: 'Name',
      formEmailLabel: 'Email',
      formMessageLabel: 'Message',
      formNamePlaceholder: 'Your name…',
      formEmailPlaceholder: 'you@example.com',
      formMessagePlaceholder: 'Your message…',
      submitLabel: 'Send inquiry',
      sendingLabel: 'Sending…',
      copiedLabel: 'Copied',
      copyFailedLabel: 'Couldn’t copy',
      copyEmailAriaLabel: 'Copy email address',
      locationLabel: 'Location',
      errors: {
        'missing-fields': 'Please fill in all fields.',
        'invalid-email': 'Please enter a valid email address.',
        'server-error': 'Something went wrong. Please try again later.',
        'rate-limited':
          'A lot of messages are coming in right now. Please try again in a few minutes, or email me directly.',
        'sender-limited':
          'You’ve already sent me several messages just now. Please try again in a few minutes, or email me directly.',
      },
      fieldErrors: {
        name: 'Please enter your name.',
        email: 'Please enter your email.',
        emailFormat: 'This email address doesn’t look right.',
        message: 'Please write your message.',
      },
    },
    journal: {
      eyebrow: 'Beyond code',
      title: 'Journal',
      description: 'Travel, sport, achievements, and milestones — another side of the journey.',
      emptyState: 'No entries have been published yet.',
      featuredBadge: 'Featured',
      allCategoriesLabel: 'All',
      filterAriaLabel: 'Filter entries by category',
      countSuffix: 'entries',
      readMoreLabel: 'Read entry',
      backLabel: '← Back to journal',
      adjacentNavAriaLabel: 'Journal navigation',
      previousEntryLabel: 'Previous memory',
      nextEntryLabel: 'Next memory',
      tagsAriaLabel: 'Tags',
      readingTime: '{minutes} min read',
      viewAllLabel: 'See the whole journal →',
      shelfNavLabel: 'Go to an entry',
    },
    lightbox: {
      closeLabel: 'Close',
      nextLabel: 'Next image',
      previousLabel: 'Previous image',
      dialogLabel: 'Image viewer',
      galleryLabel: 'Photo gallery',
      carouselRole: 'carousel',
      slideRole: 'slide',
      slideCounter: '{index} of {total}',
      zoomInLabel: 'Zoom in',
      zoomOutLabel: 'Zoom out',
    },
    video: {
      playLabel: 'Play video',
      pauseLabel: 'Pause video',
    },
    preview: {
      banner: 'Previewing drafts',
      exit: 'Exit preview',
    },
    routeError: routeErrorCopy.en,
    notFound: {
      title: 'This page does not exist.',
      description:
        'The link may be outdated, or the page may have been unpublished. Everything else is still where you left it.',
      home: 'Back to home',
      back: 'Browse the projects',
      hint: 'Psst… try throwing the shapes around.',
    },
    markdown: {
      technologiesLabel: 'Technologies',
      otherLocaleLabel: 'En français',
      sitemapLabel: 'Sitemap',
      llmsLabel: 'Overview for agents',
    },
    meta: {
      defaultTitle: 'Developer Portfolio',
      defaultDescription: 'Developer portfolio built with Payload CMS and Next.js.',
      fallbackName: 'Portfolio',
    },
  },
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale]
}
