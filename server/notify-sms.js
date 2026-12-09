// SMS alert after each table request, sent through Twilio (https://www.twilio.com).
//
// Settings (Vercel → Settings → Environment Variables; see README → SMS alerts):
//   TWILIO_ACCOUNT_SID   from the Twilio console (starts with AC…)
//   TWILIO_AUTH_TOKEN    from the Twilio console
//   TWILIO_FROM          the sending number from Twilio (e.g. +1…), or a Messaging Service id (MG…)
//   SMS_TO               who gets the alert, e.g. +37491234567 (several: separate with commas)
//   SMS_NAME             optional: name at the start of the message (default "44 Lounge")
//
// Nothing is sent until all four required settings exist, so the site works the same without them.

// "+374 91 23-45-67" → "+37491234567"; anything that is not a full international number is skipped
export function smsRecipients(list) {
  return String(list || '')
    .split(/[,;\n]/)
    .map((n) => n.replace(/[\s()-]/g, ''))
    .filter((n) => /^\+\d{8,15}$/.test(n));
}

function shortDate(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

// Short on purpose: up to 160 plain-Latin characters is one SMS part (the cheapest). A guest name in
// Armenian or Russian letters makes the SMS use more parts, which costs a little more.
export function smsText(b, name = '44 Lounge') {
  const guests = `${b.guests} ${b.guests === 1 ? 'guest' : 'guests'}`;
  const when = `${shortDate(b.date)} ${b.time || 'any time'}`;
  return `${name}: new table request. ${b.name}, ${guests}, ${when}. Tel ${b.phone}. Confirm in admin.`;
}

/** Sends the alert to every SMS_TO number. Returns how many were sent (0 when not set up or all failed). */
export async function notifySms(booking, env = process.env) {
  const sid = env.TWILIO_ACCOUNT_SID;
  const token = env.TWILIO_AUTH_TOKEN;
  const from = (env.TWILIO_FROM || '').trim();
  const to = smsRecipients(env.SMS_TO);
  if (!sid || !token || !from || !to.length) return 0;

  const body = smsText(booking, env.SMS_NAME || '44 Lounge');
  const auth = `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`;
  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;

  const results = await Promise.all(
    to.map(async (number) => {
      const form = new URLSearchParams({ To: number, Body: body });
      // a Messaging Service id (MG…) or a sending number
      if (/^MG[0-9a-f]{32}$/i.test(from)) form.set('MessagingServiceSid', from);
      else form.set('From', from);
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { Authorization: auth, 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form,
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) return true;
        const data = await res.json().catch(() => ({}));
        console.error(`[sms] not sent to ${number.slice(0, 6)}…: ${data.message || res.status}`);
        return false;
      } catch (e) {
        console.error('[sms] not sent:', e.message);
        return false;
      }
    })
  );
  return results.filter(Boolean).length;
}
