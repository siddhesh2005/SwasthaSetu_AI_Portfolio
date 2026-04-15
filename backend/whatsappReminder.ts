import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from "qrcode-terminal";
import { Patient } from './models/Patient.js';
import { DietHistory } from './models/DietHistory.js';
import cron from 'node-cron';

interface ReminderState {
  patientId: string;
  mealIndex: number;
  status: 'initial_reminder' | 'second_reminder_sent' | 'completed' | 'missed';
  timeout?: NodeJS.Timeout;
}

const client = new Client({
  authStrategy: new LocalAuth({ clientId: "meal-reminder-system-v3" }),
  puppeteer: {
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-accelerated-2d-canvas",
      "--no-first-run",
      "--no-zygote",
      "--single-process",
      "--disable-gpu"
    ],
  },
});

export const activeReminders = new Map<string, ReminderState>();
export const scheduledCronTasks = new Map<string, any[]>(); // Track cron tasks per patientId
let isWhatsAppReady = false;

// Helper to validate time string format HH:mm
const isValidTime = (time: any): boolean => {
  if (!time || typeof time !== 'string') return false;
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
};

// Helper function to send the reminder message
export const sendReminder = async (targetNumber: string, mealName: string, patientName: string) => {
  const message = `Reminder for your meal: **${mealName}**.
Have you taken your meal? Please reply with **yes** or **no**.`;
  try {
    if (!isWhatsAppReady) {
      console.log("⏳ WhatsApp client not ready yet, waiting for handshake...");
      let attempts = 0;
      while (!isWhatsAppReady && attempts < 40) { // Wait up to 40 seconds
        await new Promise(resolve => setTimeout(resolve, 1000));
        attempts++;
      }
      if (!isWhatsAppReady) {
        throw new Error("WhatsApp client failed to initialize in time (40s timeout)");
      }
    }

    // Resolve the official WhatsApp ID (LID) for the number
    // Strip any non-digit characters to be safe
    const cleanNumber = targetNumber.replace(/\D/g, '');
    const numberId = await client.getNumberId(cleanNumber);
    
    if (!numberId) {
      console.error(`❌ [INVALID NUMBER] WhatsApp could not find an ID for: ${cleanNumber}. Make sure the country code is included.`);
      return;
    }

    await client.sendMessage(numberId._serialized, message);
    console.log(`📤 [SENT] Reminder to ${patientName} (${numberId._serialized}) for: ${mealName}`);
  } catch (e: any) {
    console.error(`❌ [SEND FAILED] to ${targetNumber}: ${e?.message || e}`);
  }
};

// Function to schedule reminders for a patient
const scheduleRemindersForPatient = async (patient: any) => {
  if (!patient.enableWhatsAppReminders || !patient.whatsappNumber) return;

  const targetNumber = patient.whatsappNumber;
  
  // 1) Handle current daily dietPlan if it exists (legacy support)
  if (patient.dietPlan && Array.isArray(patient.dietPlan)) {
    patient.dietPlan.forEach((meal: any, index: number) => {
      try {
        if (!isValidTime(meal.time)) {
          console.warn(`[SKIP] Invalid meal time for daily meal: ${meal.name} (${meal.time})`);
          return;
        }

        const [hours, minutes] = meal.time.split(':').map(Number);
        const cronExpression = `${minutes} ${hours} * * *`;
        const task = cron.schedule(cronExpression, async () => {
          const key = `${patient._id}-daily-${index}`;
          if (activeReminders.has(key)) return;
          activeReminders.set(key, { patientId: patient._id.toString(), mealIndex: index, status: 'initial_reminder' });
          await sendReminder(chatId, meal.name, patient.name);
        });

        const patientTasks = scheduledCronTasks.get(patient._id.toString()) || [];
        patientTasks.push(task);
        scheduledCronTasks.set(patient._id.toString(), patientTasks);
        console.log(`[SCHEDULED] Daily meal: ${meal.name} at ${meal.time} for ${patient.name}`);
      } catch (err) {
        console.error(`[ERROR] Failed to schedule daily meal ${meal.name}:`, err);
      }
    });
  }

  // 2) Handle weeklyDietPlan (Primary source)
  if (patient.weeklyDietPlan && patient.weeklyDietPlan.days) {
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    console.log(`[DEBUG] Checking weekly plan for ${patient.name}. Today is: ${todayName}`);
    
    // Safety check for .find (sometimes Mongoose arrays behave differently)
    const daysRaw = Array.isArray(patient.weeklyDietPlan.days) ? patient.weeklyDietPlan.days : [];
    const todayPlan = daysRaw.find((d: any) => d.day === todayName);

    if (todayPlan && todayPlan.meals && Array.isArray(todayPlan.meals)) {
      console.log(`[DEBUG] Found ${todayPlan.meals.length} meals for ${todayName}`);
      todayPlan.meals.forEach((meal: any, index: number) => {
        try {
          let mealTime = "08:00";
          switch (meal.type) {
            case "Breakfast": mealTime = isValidTime(patient.breakfastTime) ? patient.breakfastTime! : "08:00"; break;
            case "Lunch":     mealTime = isValidTime(patient.lunchTime)     ? patient.lunchTime!     : "13:00"; break;
            case "Snack":     mealTime = isValidTime(patient.snacksTime)    ? patient.snacksTime!    : "17:00"; break;
            case "Dinner":    mealTime = isValidTime(patient.dinnerTime)    ? patient.dinnerTime!    : "20:00"; break;
          }

          const [hours, minutes] = mealTime.split(':').map(Number);
          const cronExpression = `${minutes} ${hours} * * *`;

          const task = cron.schedule(cronExpression, async () => {
            const key = `${patient._id}-weekly-${todayName}-${index}`;
            if (activeReminders.has(key)) return;

            activeReminders.set(key, {
              patientId: patient._id.toString(),
              mealIndex: index,
              status: 'initial_reminder'
            });

            await sendReminder(targetNumber, meal.name, patient.name);
            console.log(`[TRIGGERED] Reminder for ${patient.name}: ${meal.name} (Time: ${mealTime})`);
          });

          const patientTasks = scheduledCronTasks.get(patient._id.toString()) || [];
          patientTasks.push(task);
          scheduledCronTasks.set(patient._id.toString(), patientTasks);
          console.log(`[SCHEDULED] Weekly meal: ${meal.name} (${meal.type}) at ${mealTime} for ${patient.name} (Cron: ${cronExpression})`);
        } catch (err) {
          console.error(`[ERROR] Failed to schedule weekly meal ${meal.name}:`, err);
        }
      });
    } else {
      console.log(`[DEBUG] No meal plan found for ${todayName} in database.`);
    }
  }
};

// Load all patients and schedule reminders
const initializeReminders = async () => {
  try {
    console.log("🔄 Initializing all patient reminders...");
    const patients = await Patient.find({ enableWhatsAppReminders: true });
    for (const patient of patients) {
      await scheduleRemindersForPatient(patient);
    }
    console.log(`✅ Loaded reminders for ${patients.length} patients.`);
  } catch (err) {
    console.error("❌ Failed to initialize reminders:", err);
  }
};

// 2) Show QR to pair your phone
client.on("qr", (qr) => {
  console.log("\nScan this QR with WhatsApp on your phone:");
  qrcode.generate(qr, { small: true });
});

// 3) Ready event
client.on("ready", async () => {
  console.log("✅ WhatsApp client is ready!");
  isWhatsAppReady = true;
  await initializeReminders();
});

// 4) Receive messages and process the response
client.on("message", async (msg) => {
  try {
    const from = msg.from;
    
    // FILTER: ONLY ignore status updates. 
    // Do NOT ignore @lid, as modern accounts frequently use LIDs for chat.
    if (from.includes('status@broadcast')) {
      return;
    }

    const text = (msg.body || "").trim().toLowerCase();
    
    // Broaden positive/negative matching
    const positiveWords = ['yes', 'y', 'ys', 'yea', 'yep', 'ok', 'okay', 'done'];
    const negativeWords = ['no', 'n', 'nope', 'nah', 'not yet'];
    
    const isPositive = positiveWords.includes(text);
    const isNegative = negativeWords.includes(text);

    // If it's not a recognized command, we can either ignore it or ask for clarification.
    // For meal tracking, we only care about yes/no.
    if (!isPositive && !isNegative) {
      // If we are in an active session, maybe reply to help the user?
      // For now, let's just log it to see what they are sending.
      // console.log(`📨 [OTHER] from ${from}: "${text}"`);
      return;
    }

    console.log(`📨 [RESPONSE] from ${from}: "${text}" (Match: ${isPositive ? 'POSITIVE' : 'NEGATIVE'})`);

    // Resolve the official phone number from the contact object
    // This handles LIDs correctly!
    const contact = await msg.getContact();
    const whatsappNumber = contact.number; // This is the plain number like "918446271685"
    
    console.log(`🔍 [IDENTITY] Resolved sender to phone number: ${whatsappNumber}`);

    // Look for patient matching this number or the normalized number
    const patient = await Patient.findOne({ 
      $or: [
        { whatsappNumber: whatsappNumber },
        { whatsappNumber: { $regex: whatsappNumber + '$' } }, // Ends with the number
        { whatsappNumber: whatsappNumber.replace(/^91/, '') } // Without country code (India fallback)
      ],
      enableWhatsAppReminders: true 
    });
    
    if (!patient) {
      // If we got a 'yes' or 'no' but no patient matches, it might be a wrong number or unconfigured.
      console.log(`🔍 No active patient found for incoming response from: ${whatsappNumber}`);
      return;
    }

    // Find active reminder for this patient
    let activeKey: string | undefined;
    for (const [key, state] of activeReminders) {
      if (state.patientId === patient._id.toString()) {
        activeKey = key;
        break;
      }
    }
    
    if (!activeKey) {
      console.log(`ℹ️ Received "${text}" from ${patient.name} but no active tracking session found.`);
      return;
    }

    console.log(`📝 Processing response for ${patient.name}: ${text}`);
    const state = activeReminders.get(activeKey)!;
    
    // For legacy/daily plans (we need a fallback if state.mealIndex is used incorrectly)
    const meal = (patient.dietPlan && patient.dietPlan[state.mealIndex]) || { name: "Scheduled Meal", time: "00:00", calories: 0 };

    if (isPositive) {
      if (state.timeout) clearTimeout(state.timeout);
      state.status = 'completed';
      activeReminders.delete(activeKey);

      // Add to diet history
      const timeStr = meal.time || "12:00";
      const [hours] = timeStr.split(':').map(Number);
      let mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' = 'snack';
      if (hours >= 6 && hours < 11) mealType = 'breakfast';
      else if (hours >= 12 && hours < 16) mealType = 'lunch';
      else if (hours >= 19 && hours < 23) mealType = 'dinner';

      await DietHistory.create({
        patientId: patient._id,
        mealType,
        foodName: meal.name,
        nutrients: {
          calories: meal.calories || 0,
        },
      });

      console.log(`✅ Status: Completed - ${patient.name} recorded meal.`);
      await client.sendMessage(from, `✅ Great! Your meal "${meal.name}" has been recorded.`);
      return;
    }

    if (isNegative) {
      if (state.status === 'initial_reminder') {
        await client.sendMessage(from, "No problem. You will get one follow-up reminder in 30 minutes.");
        console.log(`⏳ Status: Pending - ${patient.name} (not yet eaten). Follow-up set.`);
        state.status = 'second_reminder_sent';

        state.timeout = setTimeout(async () => {
          try {
            if (activeReminders.has(activeKey) && activeReminders.get(activeKey)!.status === 'second_reminder_sent') {
              const currentState = activeReminders.get(activeKey)!;
              currentState.status = 'missed';
              activeReminders.delete(activeKey);
              console.log(`❌ Status: Missed - ${patient.name} (timer expired).`);
              await client.sendMessage(from, `⏰ Follow-up: Don't forget to take your meal "${meal.name}" when you can!`);
            }
          } catch (timerErr) {
            console.error("Error in follow-up timeout:", timerErr);
          }
        }, 30 * 60 * 1000); 
        return;
      }

      if (state.status === 'second_reminder_sent') {
        if (state.timeout) clearTimeout(state.timeout);
        state.status = 'missed';
        activeReminders.delete(activeKey);
        console.log(`❌ Status: Missed - ${patient.name} marked as skipped.`);
        await client.sendMessage(from, `📝 Noted. Meal "${meal.name}" marked as skipped.`);
        return;
      }
    }
  } catch (err) {
    console.error("❌ Error in WhatsApp message handler:", err);
  }
});

// 5) Handle disconnects
client.on("disconnected", (reason) => {
  console.error("❌ Disconnected:", reason);
  process.exit(1);
});

// Start the client
export const startWhatsAppClient = () => {
  client.initialize();
};

// Function to reschedule for a patient (when profile updated)
export const rescheduleForPatient = async (patientId: string) => {
  // 1) Stop and clear existing cron tasks
  const existingTasks = scheduledCronTasks.get(patientId.toString());
  if (existingTasks) {
    existingTasks.forEach(task => task.stop());
    scheduledCronTasks.delete(patientId.toString());
    console.log(`[CLEARED] Cron tasks for patient: ${patientId}`);
  }

  // 2) Clear existing message states (follow-up timers)
  for (const [key, state] of activeReminders) {
    if (state.patientId === patientId.toString()) {
      if (state.timeout) clearTimeout(state.timeout);
      activeReminders.delete(key);
    }
  }

  const patient = await Patient.findById(patientId);
  if (patient) {
    await scheduleRemindersForPatient(patient);
  }
};