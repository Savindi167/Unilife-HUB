/**
 * Reusable input-validation helpers.
 * Each function returns an array of error strings (empty = valid).
 */

const MOODS = ['great', 'good', 'neutral', 'bad', 'terrible'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE  = /^\d{4}-\d{2}-\d{2}$/;

function validateWellbeing(body) {
  const errors = [];

  if (!body.userId) errors.push('userId is required.');

  if (!body.mood || !MOODS.includes(body.mood))
    errors.push(`mood must be one of: ${MOODS.join(', ')}.`);

  const sleep = Number(body.sleepHours);
  if (body.sleepHours === undefined || body.sleepHours === null || body.sleepHours === '')
    errors.push('sleepHours is required.');
  else if (isNaN(sleep) || sleep < 0 || sleep > 24)
    errors.push('sleepHours must be between 0 and 24.');

  if (body.waterIntake !== undefined && body.waterIntake !== null && body.waterIntake !== '') {
    const water = Number(body.waterIntake);
    if (isNaN(water) || water < 0 || water > 20)
      errors.push('waterIntake must be between 0 and 20.');
  }

  if (body.stressLevel !== undefined && body.stressLevel !== null && body.stressLevel !== '') {
    const stress = Number(body.stressLevel);
    if (isNaN(stress) || stress < 1 || stress > 10)
      errors.push('stressLevel must be between 1 and 10.');
  }

   if (body.notes && body.notes.length > 20)
    errors.push('notes must be 10 characters or fewer.');

  if (body.date && !DATE_RE.test(body.date))
    errors.push('date must be in YYYY-MM-DD format.');

  return errors;
}


function validateWellbeingUpdate(body) {
  const errors = [];

  if (body.mood !== undefined && !MOODS.includes(body.mood))
    errors.push(`mood must be one of: ${MOODS.join(', ')}.`);

  if (body.sleepHours !== undefined && body.sleepHours !== '') {
    const sleep = Number(body.sleepHours);
    if (isNaN(sleep) || sleep < 0 || sleep > 24)
      errors.push('sleepHours must be between 0 and 24.');
  }

  if (body.waterIntake !== undefined && body.waterIntake !== '') {
    const water = Number(body.waterIntake);
    if (isNaN(water) || water < 0 || water > 20)
      errors.push('waterIntake must be between 0 and 20.');
  }

  if (body.stressLevel !== undefined && body.stressLevel !== '') {
    const stress = Number(body.stressLevel);
    if (isNaN(stress) || stress < 1 || stress > 10)
      errors.push('stressLevel must be between 1 and 10.');
  }

  if (body.notes && body.notes.length > 20)
    errors.push('notes must be 20 characters or fewer.');

  return errors;
}

function validateHabit(body) {
  const errors = [];

  if (!body.userId) errors.push('userId is required.');

  if (!body.name || !body.name.trim())
    errors.push('Habit name is required.');
  else if (body.name.trim().length > 100)
    errors.push('Habit name must be 100 characters or fewer.');

  const target = Number(body.targetValue);
  if (body.targetValue === undefined || body.targetValue === null || body.targetValue === '')
    errors.push('targetValue is required.');
  else if (isNaN(target) || target <= 0)
    errors.push('targetValue must be greater than 0.');

  return errors;
}

function validateAuth(body, isRegister = false) {
  const errors = [];

  if (isRegister) {
    if (!body.name || !body.name.trim())
      errors.push('Name is required.');
    else if (body.name.trim().length < 2)
      errors.push('Name must be at least 2 characters.');
    else if (body.name.trim().length > 100)
      errors.push('Name must be 100 characters or fewer.');
  }

  if (!body.email || !body.email.trim())
    errors.push('Email is required.');
  else if (!EMAIL_RE.test(body.email.trim()))
    errors.push('Please provide a valid email address.');

  if (!body.password)
    errors.push('Password is required.');
  else if (body.password.length < 6)
    errors.push('Password must be at least 6 characters.');

  return errors;
}

module.exports = { validateWellbeing, validateWellbeingUpdate, validateHabit, validateAuth };
