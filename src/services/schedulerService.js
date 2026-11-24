/**
 * Grace Touch Massage - Automated Maintenance & Background Task Scheduler
 * Handles automatic 24-hour advance reminder jobs and session cache purges
 */

import { notificationService } from './notificationService.js';
import config from '../../config/default.js';
import { DateTime } from 'luxon';

class SchedulerService {
  constructor() {
    this.timerId = null;
    this.intervalMs = 30 * 60 * 1000; // Run every 30 minutes
    this.isRunning = false;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;

    console.log('⏰ Grace Touch Background Scheduler started (Interval: 30m).');

    // Initial check after 5 seconds
    setTimeout(() => {
      this.executeRoutine();
    }, 5000);

    // Standing interval
    this.timerId = setInterval(() => {
      this.executeRoutine();
    }, this.intervalMs);
  }

  stop() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.isRunning = false;
    console.log('⏰ Grace Touch Background Scheduler stopped.');
  }

  async executeRoutine() {
    try {
      const nowEat = DateTime.now().setZone(config.business.timezone);
      
      // 1. Check & send 24-hour advance appointment reminders
      const reminderResults = await notificationService.send24HourReminders();
      if (reminderResults.remindersSent > 0) {
        console.log(`⏰ [Scheduler] Sent ${reminderResults.remindersSent} advance reminders for ${reminderResults.dateChecked} (${nowEat.toFormat('HH:mm')} EAT).`);
      }
    } catch (err) {
      console.warn('⚠️ [Scheduler] Routine error:', err.message);
    }
  }
}

export const schedulerService = new SchedulerService();
export default schedulerService;
