/**
 * Diagnoses email delivery from whatever machine it is run on.
 *
 * Usage:
 *   node scripts/testEmail.js                  # config + connectivity + auth
 *   node scripts/testEmail.js you@example.com  # also sends a real OTP email
 *
 * Run this on the server when OTP or order emails are not arriving. It checks
 * each layer separately so the failing one is obvious.
 */
import dotenv from 'dotenv';
import net from 'net';
import dns from 'dns/promises';

dotenv.config();

const target = process.argv[2];

const mask = (value) => {
  if (!value) return '(not set)';
  if (value.length <= 4) return '*'.repeat(value.length);
  return `${value.slice(0, 2)}${'*'.repeat(value.length - 4)}${value.slice(-2)}`;
};

const line = (label, value) => console.log(`  ${label.padEnd(14)} ${value}`);

const checkPort = (host, port) =>
  new Promise((resolve) => {
    const socket = new net.Socket();
    const done = (result) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(10000);
    socket.once('connect', () => done({ ok: true }));
    socket.once('timeout', () => done({ ok: false, reason: 'timed out after 10s' }));
    socket.once('error', (error) => done({ ok: false, reason: error.message }));
    socket.connect(port, host);
  });

const run = async () => {
  const host = process.env.EMAIL_HOST;
  const port = process.env.EMAIL_PORT;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  const from = process.env.EMAIL_FROM;

  console.log('\n=== 1. Configuration ===');
  line('EMAIL_HOST', host || '(not set)');
  line('EMAIL_PORT', port || '(not set)');
  line('EMAIL_USER', user || '(not set)');
  line('EMAIL_FROM', from || '(not set)');
  line('EMAIL_PASS', `${mask(pass)}  (length ${pass ? pass.length : 0})`);
  line('secure mode', String(port === '465'));

  const missing = ['EMAIL_HOST', 'EMAIL_PORT', 'EMAIL_USER', 'EMAIL_PASS', 'EMAIL_FROM'].filter(
    (key) => !process.env[key]
  );

  if (missing.length) {
    console.log(`\n  PROBLEM: missing ${missing.join(', ')} in this machine's .env`);
    process.exit(1);
  }

  // A Gmail app password is 16 characters. Pasting it with the spaces Google
  // displays is a common and silent cause of auth failure.
  if (host.includes('gmail') && /\s/.test(pass)) {
    console.log('\n  PROBLEM: EMAIL_PASS contains spaces. Gmail shows app passwords');
    console.log('  as "abcd efgh ijkl mnop" but they must be stored without spaces.');
  } else if (host.includes('gmail') && pass.length !== 16) {
    console.log(`\n  WARNING: Gmail app passwords are 16 characters, this one is ${pass.length}.`);
    console.log('  If this is your normal account password it will not work —');
    console.log('  Gmail requires an app password for SMTP.');
  }

  console.log('\n=== 2. DNS ===');
  try {
    const addresses = await dns.lookup(host, { all: true });
    line('resolved', addresses.map((a) => a.address).join(', '));
  } catch (error) {
    console.log(`  PROBLEM: cannot resolve ${host} — ${error.message}`);
    process.exit(1);
  }

  console.log('\n=== 3. Outbound connectivity ===');
  const result = await checkPort(host, Number(port));
  if (result.ok) {
    line(`${host}:${port}`, 'reachable');
  } else {
    console.log(`  PROBLEM: cannot reach ${host}:${port} — ${result.reason}`);
    console.log('\n  This is a network problem, not an application one. Outbound SMTP');
    console.log('  is blocked. On AWS, check the security group egress rules; some');
    console.log('  providers also block SMTP ports by default and require a request');
    console.log('  to unblock them. Port 465 is worth trying as an alternative.');
    process.exit(1);
  }

  console.log('\n=== 4. SMTP authentication ===');
  const { default: EmailService } = await import('../src/services/emailService.js');

  try {
    await EmailService.transporter.verify();
    line('verify', 'OK — credentials accepted');
  } catch (error) {
    console.log(`  PROBLEM: ${error.message}`);
    if (error.responseCode === 535 || /credentials|username|password/i.test(error.message)) {
      console.log('\n  The server rejected the login. Usually one of:');
      console.log('   - the Gmail app password was revoked or regenerated');
      console.log('   - 2-Step Verification was turned off (app passwords stop working)');
      console.log('   - EMAIL_PASS is the account password rather than an app password');
      console.log('  Generate a new one at https://myaccount.google.com/apppasswords');
    }
    process.exit(1);
  }

  if (!target) {
    console.log('\n=== 5. Send test ===');
    console.log('  Skipped. Pass an address to send a real OTP email:');
    console.log('    node scripts/testEmail.js you@example.com');
    console.log('\nConfig, connectivity and auth all pass on this machine.');
    return;
  }

  console.log(`\n=== 5. Sending a test OTP email to ${target} ===`);
  try {
    const info = await EmailService.sendOTPEmail(target, '123456');
    line('accepted', JSON.stringify(info.accepted));
    line('rejected', JSON.stringify(info.rejected));
    line('response', info.response);
    console.log('\n  The mail server accepted it. If it does not appear in the inbox,');
    console.log('  check Spam and the Promotions tab — a plain Gmail sender with no');
    console.log('  SPF/DKIM for your domain is filtered aggressively.');
  } catch (error) {
    console.log(`  PROBLEM: ${error.message}`);
    process.exit(1);
  }
};

run().catch((error) => {
  console.error('\nUnexpected failure:', error);
  process.exit(1);
});
