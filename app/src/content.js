// Site copy for the Eval clinic. Plain config, owned by the practice owner.
// Everything marked TODO(owner) is neutral placeholder copy: replace it before launch.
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
  // TODO(owner): confirm headline.
  headline: 'Is your AI system actually working? Describe your evaluation problem.',
  // TODO(owner): confirm the offer (what selected questions get, and when).
  offer:
    'Submit your evaluation challenge. Selected questions get a written review.',
  // TODO(owner): confirm how the clinic works.
  steps: [
    'Describe the system you are building and what you are unsure about.',
    'Choose whether an anonymised version appears on the public board.',
    'Others can upvote questions they share. Selected questions get a written review.'
  ],
  // TODO(owner): your name as it should appear on the page.
  ownerName: 'TODO(owner)',
  // TODO(owner): one factual sentence about who you are (optional).
  ownerBio: '',
  // TODO(owner): scheduling link, e.g. a calendar booking page. Empty hides the link.
  bookCallUrl: '',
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
