// Site copy for the Eval clinic. Plain config, owned by the practice owner.
// Copy confirmed by the owner on 2026-12-10.
// Do not add credentials, testimonials or results that are not real.

/**
 * @typedef {object} Content
 * @property {string} siteName
 * @property {string} headline
 * @property {string} offer
 * @property {string[]} steps
 * @property {string} ownerName      'TODO(owner)' renders as nothing
 * @property {string} ownerBio       empty renders as nothing
 * @property {string} bookCallUrl    empty hides the "book a call" link
 * @property {string} privacyNote
 */

/** @type {Content} */
export const content = {
  siteName: 'Eval clinic',
  headline: 'Is your AI system actually working? Describe your evaluation problem.',
  offer:
    'Submit your evaluation challenge. Selected questions get a written review.',
  steps: [
    'Describe the system you are building and what you are unsure about.',
    'Choose whether an anonymised version appears on the public board.',
    'Others can upvote questions they share. Selected questions get a written review.'
  ],
  ownerName: 'Mohcine Madkour',
  ownerBio:
    'AI engineer helping teams find out whether their LLM features actually work, through error analysis and tests they can trust.',
  bookCallUrl: 'https://calendar.app.google/4CJ2Qo6XSxyEUWeg8',
  privacyNote:
    'We store your question and, only if you give them, your contact details. ' +
    'Contact details are used only to reply to you about this question. ' +
    'They are never shown publicly or shared. The public board only shows the title, ' +
    'description, system type, stage, status and vote count of questions you mark as public.'
};

/**
 * True when a content value is still an unreplaced placeholder.
 * @param {string | undefined} value
 */
export function isPlaceholder(value) {
  return !value || value.trim() === '' || value.includes('TODO(owner)');
}
