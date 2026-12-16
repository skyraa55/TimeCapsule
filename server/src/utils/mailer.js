// Email delivery is NOT configured in this MVP (see README "Known limitations").
// In development the reset link is printed to the server console.
// In tests the messages are kept in `outbox` so the flow can be verified.
const outbox = [];

async function sendMail({ to, subject, text }) {
  if (process.env.NODE_ENV === 'test') {
    outbox.push({ to, subject, text });
    return;
  }
  if (process.env.NODE_ENV !== 'production') {
    console.log(`\n[mailer] To: ${to}\n[mailer] ${subject}\n[mailer] ${text}\n`);
  }
  // Production: plug in an SMTP/transactional provider here.
}

module.exports = { sendMail, outbox };
