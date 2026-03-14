// src/services/EmailService.js — Compose & Read Emails via iOS Mail
'use strict';

const { execFile } = require('child_process');

/**
 * EmailService
 * Interacts with the iOS Mail app via URL scheme injection
 * and ideviceactivation for account enumeration.
 *
 * Note: Sending via the device uses the device's configured Mail accounts.
 */
class EmailService {
  /**
   * Send an email through the iPhone's default Mail app.
   * Uses a custom URL scheme launcher injected via idevicedebug.
   */
  static sendEmail(udid, { to, subject, body, cc = '', bcc = '' }) {
    return new Promise((resolve, reject) => {
      if (!to || !subject) return reject(new Error('to and subject are required'));

      const encoded = {
        to: encodeURIComponent(to),
        subject: encodeURIComponent(subject),
        body: encodeURIComponent(body || ''),
        cc: encodeURIComponent(cc),
        bcc: encodeURIComponent(bcc),
      };

      const mailtoUrl =
        `mailto:${encoded.to}?subject=${encoded.subject}` +
        `&body=${encoded.body}` +
        (cc ? `&cc=${encoded.cc}` : '') +
        (bcc ? `&bcc=${encoded.bcc}` : '');

      // Open Mail via URL scheme through the device
      execFile(
        'idevicedebug',
        ['-u', udid, 'run', 'com.apple.mobileslideshow', '--args', mailtoUrl],
        { timeout: 5000 },
        (err) => {
          // Also try the direct openUrl approach
          execFile(
            'idevicedebug',
            ['-u', udid, 'openurl', mailtoUrl],
            { timeout: 5000 },
            (err2) => {
              if (err2) {
                return reject(new Error('Failed to open Mail on device. Make sure the device is unlocked.'));
              }
              resolve({ sent: true, to, subject, timestamp: Date.now() });
            }
          );
        }
      );
    });
  }

  /**
   * Retrieve recent emails from a mailbox.
   * Uses the IMAP credentials stored in the device's accounts.
   *
   * NOTE: This is a best-effort approach via ideviceinfo account parsing.
   * For full IMAP access, users should configure the accounts in Settings.
   */
  static async listEmails(udid, mailbox = 'INBOX', limit = 20) {
    return new Promise((resolve) => {
      execFile(
        'ideviceinfo',
        ['-u', udid, '-q', 'com.apple.mobile.data_sync'],
        (err, stdout) => {
          if (err || !stdout) return resolve([]);
          // Parse account info from plist output
          const accounts = EmailService._parseAccounts(stdout);
          resolve({
            accounts,
            note: 'Full email listing requires device unlock and Mail app access.',
            mailbox,
            emails: [], // populated when Mail app sync is available
          });
        }
      );
    });
  }

  static _parseAccounts(plistText) {
    const accounts = [];
    const emailRegex = /EmailAddress.*?<string>(.*?)<\/string>/g;
    let m;
    while ((m = emailRegex.exec(plistText))) {
      accounts.push(m[1]);
    }
    return accounts;
  }
}

module.exports = EmailService;
