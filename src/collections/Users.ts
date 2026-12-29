import { APIError, type CollectionBeforeDeleteHook, type CollectionConfig } from 'payload'

import { resetPasswordEmailHTML } from '@/lib/passwordReset'

/**
 * A user's MCP API keys go with them: a key's `user` is required, so the
 * database refuses to delete a user who still owns one.
 */
const deleteMcpKeys: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { errors } = await req.payload.delete({
    collection: 'payload-mcp-api-keys',
    overrideAccess: true,
    req,
    where: { user: { equals: id } },
  })

  // A bulk delete reports failures instead of throwing: without this, the
  // user's deletion would fail later on the key's foreign key, less clearly.
  if (errors.length > 0) {
    throw new APIError('Les clés d’API MCP de cet utilisateur n’ont pas pu être supprimées.', 500)
  }
}

/**
 * How long a second "Mot de passe oublié" for the same account is ignored.
 * The form is public, and each request sends an email and replaces the
 * previous link: at Payload's default of 15 seconds, anyone who knows the
 * address could use up the Resend quota, which the contact notifications
 * share, and keep cancelling the link the editor just received. A request
 * whose email fails to send doesn't count.
 */
export const RESET_REQUEST_INTERVAL_MS = 15 * 60 * 1000

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: 'Utilisateur',
    plural: 'Utilisateurs',
  },
  admin: {
    description: 'Comptes autorisés à se connecter à cet espace d’administration.',
    useAsTitle: 'email',
    // An account is never something rich text may point at: a reference would
    // fill in the user's email and sessions wherever it's read.
    enableRichTextLink: false,
    enableRichTextRelationship: false,
  },
  auth: {
    // The session cookie never travels over plain HTTP. On Vercel only, where
    // every address is HTTPS: Safari drops a Secure cookie on
    // http://localhost, which would make the local admin impossible to enter.
    cookies: { secure: Boolean(process.env.VERCEL) },
    forgotPassword: {
      generateEmailHTML: resetPasswordEmailHTML,
      minRequestInterval: RESET_REQUEST_INTERVAL_MS,
    },
  },
  hooks: {
    beforeDelete: [deleteMcpKeys],
  },
  fields: [
    // Email added by default
    // Add more fields as needed
  ],
}
