#!/usr/bin/env node
/**
 * Grace Touch Massage - Administrator Account CLI Provisioner
 * Usage: npm run create-admin
 */

import readline from 'readline';
import bcrypt from 'bcryptjs';
import { db, initDatabase } from '../src/db.js';
import config from '../config/default.js';

function ask(rl, query, isPassword = false) {
  return new Promise((resolve) => {
    if (!isPassword) {
      rl.question(query, (ans) => resolve(ans.trim()));
      return;
    }

    // Mask password input on stdout
    process.stdout.write(query);
    const stdin = process.stdin;
    const oldRawMode = stdin.isRaw;
    if (stdin.setRawMode) stdin.setRawMode(true);
    stdin.resume();

    let password = '';
    const onData = (ch) => {
      ch = ch.toString('utf8');
      switch (ch) {
        case '\n':
        case '\r':
        case '\u0004':
          if (stdin.setRawMode) stdin.setRawMode(oldRawMode || false);
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          resolve(password.trim());
          break;
        case '\u0003': // Ctrl+C
          if (stdin.setRawMode) stdin.setRawMode(oldRawMode || false);
          process.stdout.write('\nAborted.\n');
          process.exit(130);
          break;
        case '\u007f':
        case '\b':
          if (password.length > 0) {
            password = password.slice(0, -1);
            process.stdout.write('\b \b');
          }
          break;
        default:
          password += ch;
          process.stdout.write('*');
          break;
      }
    };
    stdin.on('data', onData);
  });
}

async function run() {
  console.log('\n======================================================');
  console.log('   🌸 Grace Touch Massage - Admin Account Setup CLI');
  console.log('======================================================\n');

  initDatabase();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  try {
    const defaultUsername = config.admin.username || 'admin';
    const usernameInput = await ask(rl, `Admin username [${defaultUsername}]: `);
    const username = (usernameInput || defaultUsername).trim().toLowerCase();

    if (!username) {
      console.error('❌ Error: Username cannot be empty.');
      process.exit(1);
    }

    const defaultEmail = config.smtp.adminEmail || 'admin@gracetouchmassage.et';
    const emailInput = await ask(rl, `Admin notification email [${defaultEmail}]: `);
    const email = (emailInput || defaultEmail).trim();

    const password = await ask(rl, 'Enter new admin password: ', true);
    if (!password || password.length < 8) {
      console.error('❌ Error: Password must be at least 8 characters long.');
      process.exit(1);
    }

    const confirmPassword = await ask(rl, 'Confirm admin password: ', true);
    if (password !== confirmPassword) {
      console.error('❌ Error: Passwords do not match.');
      process.exit(1);
    }

    console.log('\n🔐 Generating secure bcrypt hash (10 salt rounds)...');
    const saltRounds = 10;
    const passwordHash = bcrypt.hashSync(password, saltRounds);

    const existing = db.prepare('SELECT id, username FROM admins WHERE LOWER(username) = ?').get(username);

    if (existing) {
      db.prepare(`
        UPDATE admins 
        SET password_hash = ?, email = ?, failed_attempts = 0, locked_until = NULL, role = 'admin'
        WHERE id = ?
      `).run(passwordHash, email, existing.id);
      console.log(`✅ Successfully updated password for existing admin: "${username}" (ID: ${existing.id})`);
    } else {
      const result = db.prepare(`
        INSERT INTO admins (username, password_hash, email, role, failed_attempts, locked_until)
        VALUES (?, ?, ?, 'admin', 0, NULL)
      `).run(username, passwordHash, email);
      console.log(`✅ Successfully created new administrator: "${username}" (ID: ${result.lastInsertRowid})`);
    }

    console.log('\n------------------------------------------------------');
    console.log('Your environment variable for production (Render / .env):');
    console.log(`ADMIN_USERNAME=${username}`);
    console.log(`ADMIN_PASSWORD_HASH=${passwordHash}`);
    console.log('------------------------------------------------------\n');
  } catch (err) {
    console.error('\n❌ Fatal error creating admin:', err.message);
    process.exit(1);
  } finally {
    rl.close();
  }
}

run();
