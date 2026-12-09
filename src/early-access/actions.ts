'use server';

import { Resend } from 'resend';
import { z } from 'zod';

// The early-access sign-up on the landing page. The address is saved as a contact in Resend; a
// notice to the owner is sent as well when EARLY_ACCESS_NOTIFY_EMAIL is set.

export type SignupState = { status: 'idle' | 'done' | 'error'; message: string };

const email = z.email().max(254);
const DONE: SignupState = { status: 'done', message: 'You are on the list. We will email you once, when Brrrief is ready for other teams.' };
const FAILED: SignupState = { status: 'error', message: 'That did not go through. Please try again in a minute.' };

export async function requestEarlyAccess(_previous: SignupState, form: FormData): Promise<SignupState> {
  // A field people cannot see; only scripts fill it in.
  if (form.get('company')) return DONE;

  const parsed = email.safeParse(String(form.get('email') ?? '').trim());
  if (!parsed.success) return { status: 'error', message: 'That does not look like an email address.' };

  const key = process.env.RESEND_API_KEY;
  if (!key) return FAILED;
  const resend = new Resend(key);

  const segment = process.env.EARLY_ACCESS_SEGMENT_ID;
  const saved = await resend.contacts.create({ email: parsed.data, segments: segment ? [{ id: segment }] : undefined });
  // Signing up twice is not an error for the person signing up.
  if (saved.error && !/already|exist/i.test(saved.error.message)) {
    console.error('early access: contact not saved', saved.error.name);
    return FAILED;
  }

  const notify = process.env.EARLY_ACCESS_NOTIFY_EMAIL;
  const domain = process.env.RESEND_EMAIL_DOMAIN;
  if (notify && domain) {
    const sent = await resend.emails.send({
      from: `Brrrief <hello@${domain}>`,
      to: notify,
      subject: 'New Brrrief early-access sign-up',
      text: `${parsed.data} asked for early access.`,
    });
    // The contact is saved either way; the notice is a convenience.
    if (sent.error) console.error('early access: notice not sent', sent.error.name);
  }

  return DONE;
}
