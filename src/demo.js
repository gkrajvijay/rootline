import { catalog } from './catalog.js';

export const demoStorageKey = 'rootline-serum-demo-v1';
export const demoDisclaimer = 'Prototype · ₹0, no payment · Not affiliated with Man Matters · Not medical advice';
export const safetyQuestions = [
  ['minor', 'Are you under 18?'],
  ['medical', 'Do you have a medical condition?'],
  ['acute', 'Is your hair loss sudden, patchy or painful?'],
];
export const symptomOptions = [
  ['irritation', 'Irritation or itching'],
  ['worsening', 'Hair loss getting worse'],
  ['noChange', 'No visible change'],
];

export const initialGuidance = {
  startDate: '',
  prescribedTimeline: false,
};

export const initialState = {
  safety: {},
  orders: [],
  minoxidilSku: null,
};

const dayMs = 86_400_000;
export const indianDate = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

export function daysFromStart(start, today = indianDate()) {
  return Math.max(0, Math.floor((Date.parse(today) - Date.parse(start)) / dayMs));
}

export function estimatedReviewDate(startDate, { days, months }) {
  const date = new Date(startDate);
  if (months) {
    const dayOfMonth = date.getUTCDate();
    date.setUTCMonth(date.getUTCMonth() + months + 1, 0);
    date.setUTCDate(Math.min(dayOfMonth, date.getUTCDate()));
  } else {
    date.setUTCDate(date.getUTCDate() + days);
  }
  return date.toISOString().slice(0, 10);
}

export const bottlePreviewLimit = 30;
export const refillReminderDays = [25, bottlePreviewLimit];
export const demoMonthCount = 3;
export const demoReviewDays = demoMonthCount * bottlePreviewLimit;
export const lastSelectableStartDate = (today = indianDate()) => estimatedReviewDate(today, { months: 600 });

function validUsageDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date);
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date;
}

export function demoRefillDates(guidance) {
  return (guidance.refillDates ?? []).slice(0, demoMonthCount - 1)
    .filter((date) => daysFromStart(guidance.startDate, date) < demoReviewDays);
}

export function bottleProgress(guidance, today = indianDate()) {
  if (!validUsageDate(guidance.startDate)) return null;
  const refillDates = demoRefillDates(guidance);
  const activeRefills = refillDates.filter((date) => date <= today);
  const month = activeRefills.length + 1;
  const start = activeRefills.at(-1) ?? guidance.startDate;
  const started = start <= today;
  const actualDay = started ? daysFromStart(start, today) + 1 : 0;
  const offset = daysFromStart(guidance.startDate, start);
  const nextRefill = refillDates.find((date) => date > today);
  const bottleDays = nextRefill ? daysFromStart(start, nextRefill) : bottlePreviewLimit;
  const savedPreviewDay = guidance.previewBottle == null || guidance.previewBottle === month ? guidance.previewDay : null;
  const previewDay = savedPreviewDay == null ? null : Math.min(savedPreviewDay, bottleDays);
  const day = previewDay ?? actualDay;
  return { month, day, days: offset + (previewDay ?? Math.max(0, actualDay - 1)), offset, recorded: previewDay == null,
    start, started, nextRefill, followingStart: nextRefill, bottleDays };
}

export function timelineProgress(guidance, active = bottleProgress(guidance)) {
  const next = active?.nextRefill;
  if (!next || guidance.previewPlannedRefill === false) return active;
  const preview = guidance.plannedRefillPreview;
  const dates = demoRefillDates(guidance);
  const start = preview?.start >= next && dates.includes(preview.start) ? preview.start : next;
  const index = dates.indexOf(start);
  const followingStart = dates[index + 1];
  const bottleDays = followingStart ? daysFromStart(start, followingStart) : bottlePreviewLimit;
  const previewDay = preview?.start === start && preview.day != null ? Math.min(preview.day, bottleDays) : null;
  const offset = daysFromStart(guidance.startDate, start);
  return { month: index + 2, day: previewDay ?? 1, days: offset + (previewDay ?? 0), offset, start, recorded: false, planned: true, followingStart, bottleDays };
}

export function crossedRefillReminder(previousDay, nextDay, handledThrough) {
  return refillReminderDays.findLast((day) => day > handledThrough && day > previousDay && day <= nextDay);
}

export function isSameBottle(entry, progress) {
  return Boolean(entry && progress && entry.bottle === progress.month && entry.start === progress.start
    && Boolean(entry.planned) === Boolean(progress.planned));
}

export function refillRemindersFor(guidance, progress) {
  const { month: bottle, start } = progress ?? {};
  if (progress?.planned) {
    const preview = guidance.plannedRefillPreview;
    return { bottle, start, recorded: 0, preview: preview?.start === start ? preview.remindedThrough ?? 0 : 0 };
  }
  const saved = guidance.refillReminders;
  if (isSameBottle(saved, progress)) return saved;
  if (saved && saved.start == null && saved.bottle === bottle) return { ...saved, start };
  const previouslyReminded = bottle != null && guidance.remindedBottle === bottle;
  return { bottle, start, preview: 0, recorded: previouslyReminded ? refillReminderDays[0] : 0 };
}

export function nextUnstartedRefill(orders, tracker) {
  const linked = orders.filter((order) => order.refillFor === tracker.id).reverse();
  const matchedDates = new Set(linked.map((order) => order.refillUseDate));
  const unmatchedDates = (tracker.guidance.refillDates ?? []).filter((date) => !matchedDates.has(date));
  // Refills from older versions had no explicit link to a usage date.
  const olderOrders = linked.filter((order) => order.refillUseDate === undefined);
  return olderOrders[unmatchedDates.length] ?? linked.find((order) => order.refillUseDate === null);
}

export function bottleOrdersByDate(orders, tracker) {
  const result = new Map();
  if (validUsageDate(tracker.guidance.startDate)) result.set(tracker.guidance.startDate, tracker.id);
  const dates = demoRefillDates(tracker.guidance);
  const refills = orders.filter((order) => order.refillFor === tracker.id && order.productId === tracker.productId).reverse();
  for (const order of refills) {
    if (dates.includes(order.refillUseDate) && !result.has(order.refillUseDate)) result.set(order.refillUseDate, order.id);
  }
  const unlinkedDates = dates.filter((date) => !result.has(date));
  // Older orders did not save a date link. Match those orders chronologically to the remaining dates.
  refills.filter((order) => order.refillUseDate === undefined).forEach((order, index) => {
    const date = unlinkedDates[index];
    if (date) result.set(date, order.id);
  });
  return result;
}

function withRefillDates(guidance, refillDates, start, today) {
  const planned = start > today;
  const updated = {
    ...guidance, refillDates, previewDay: null, previewPlannedRefill: planned,
    assumedRefillDates: guidance.assumedRefillDates?.filter((date) => refillDates.includes(date)),
    plannedRefillPreview: planned ? { start } : null,
  };
  return planned ? updated : { ...updated, remindedBottle: null, refillReminders: null };
}

function nextDemoRefillDate(guidance, today) {
  const refillDates = guidance.refillDates ?? [];
  const previousStart = refillDates.at(-1) ?? guidance.startDate;
  if (refillDates.length >= demoMonthCount - 1 || !validUsageDate(previousStart) || daysFromStart(guidance.startDate, today) >= demoReviewDays) return null;
  const start = estimatedReviewDate(previousStart, { days: bottlePreviewLimit });
  return daysFromStart(guidance.startDate, start) < demoReviewDays ? start : null;
}

export function canContinueDemo(orders, tracker, today = indianDate()) {
  const linked = orders.filter((order) => order.refillFor === tracker.id).length;
  if (linked >= demoMonthCount - 1) return false;
  return !validUsageDate(tracker.guidance.startDate) || Boolean(nextDemoRefillDate(tracker.guidance, today));
}

export function canEditRefillDate(guidance, today = indianDate()) {
  return (guidance.refillDates ?? []).length < demoMonthCount &&
    (demoRefillDates(guidance).some((date) => date > today) || Boolean(nextDemoRefillDate(guidance, today)));
}

export function scheduleNextBottle(guidance, today = indianDate()) {
  const start = nextDemoRefillDate(guidance, today);
  if (!start) return guidance;
  const updated = withRefillDates(guidance, [...(guidance.refillDates ?? []), start], start, today);
  return { ...updated, assumedRefillDates: [...(updated.assumedRefillDates ?? []), start] };
}

export function recordBottleStart(guidance, date, expectedBottle, today = indianDate()) {
  if (!validUsageDate(date) || date > lastSelectableStartDate(today)) return guidance;
  const refillDates = guidance.refillDates ?? [];
  const activeRefills = refillDates.filter((start) => start <= today);
  const hasFirstStart = validUsageDate(guidance.startDate) && guidance.startDate <= today;
  const currentBottle = hasFirstStart ? activeRefills.length + 1 : 0;
  if (currentBottle !== expectedBottle) return guidance;
  if (!hasFirstStart) {
    if (refillDates.length && date >= refillDates[0]) return guidance;
    return { ...guidance, startDate: date, previewDay: null, remindedBottle: null, refillReminders: null };
  }

  const previousDate = activeRefills.at(-1) ?? guidance.startDate;
  if (date <= previousDate) return guidance;
  const laterDates = refillDates.slice(activeRefills.length + 1).map((_, index) =>
    estimatedReviewDate(date, { days: (index + 1) * bottlePreviewLimit }));
  const updatedDates = [...activeRefills, date, ...laterDates];
  if (updatedDates.length >= demoMonthCount || daysFromStart(guidance.startDate, updatedDates.at(-1)) >= demoReviewDays) return guidance;
  return withRefillDates(guidance, updatedDates, date, today);
}

export function bottleDateBounds(guidance, start, today = indianDate()) {
  if (!validUsageDate(start)) return null;
  const dates = [guidance.startDate, ...(guidance.refillDates ?? [])];
  const index = dates.indexOf(start);
  if (index < 0 || (index > 0 && !demoRefillDates(guidance).includes(start))) return null;
  const earlier = dates[index - 1];
  const later = dates[index + 1];
  const lastRefill = demoRefillDates(guidance).at(-1);
  const earliest = earlier ? estimatedReviewDate(earlier, { days: 1 })
    : lastRefill ? estimatedReviewDate(lastRefill, { days: 1 - demoReviewDays }) : undefined;
  const latest = index ? estimatedReviewDate(guidance.startDate, { days: demoReviewDays - 1 }) : lastSelectableStartDate(today);
  const nextLimit = later && estimatedReviewDate(later, { days: -1 });
  return { min: earliest, max: nextLimit && nextLimit < latest ? nextLimit : latest };
}

export function editBottleStart(guidance, start, date, today = indianDate()) {
  const bounds = bottleDateBounds(guidance, start, today);
  if (!bounds || !validUsageDate(date) || (bounds.min && date < bounds.min) || date > bounds.max) return guidance;
  const isRefill = guidance.startDate !== start;
  const assumedRefillDates = guidance.assumedRefillDates?.filter((entry) => entry !== start);
  if (date === start) return guidance.assumedRefillDates?.includes(start) ? { ...guidance, assumedRefillDates } : guidance;
  const planned = isRefill && date > today;
  const updated = { ...guidance, assumedRefillDates, previewDay: null, previewPlannedRefill: planned };
  if (!isRefill) updated.startDate = date;
  else updated.refillDates = guidance.refillDates.map((entry) => entry === start ? date : entry);

  const { [start]: symptoms, ...otherSymptoms } = guidance.symptomsByStart ?? {};
  if (symptoms) updated.symptomsByStart = { ...otherSymptoms, [date]: symptoms };
  if (guidance.refillReminders?.start === start) updated.refillReminders = { ...guidance.refillReminders, start: date };
  if (planned) {
    updated.plannedRefillPreview = { start: date };
    if (guidance.plannedRefillPreview?.start === start) updated.plannedRefillPreview.remindedThrough = guidance.plannedRefillPreview.remindedThrough;
  } else if (guidance.plannedRefillPreview?.start === start) {
    updated.plannedRefillPreview = null;
  }
  return updated;
}

function restoreBottleDates(guidance) {
  const savedDates = guidance.refillDates ?? [];
  const refillDates = [];
  for (const date of savedDates) {
    const previousDate = refillDates.at(-1) ?? guidance.startDate;
    if (validUsageDate(date) && (!previousDate || date > previousDate)) refillDates.push(date);
  }
  if (refillDates.length === savedDates.length) return guidance;
  // Older versions could record a same-date refill and shift the bottle numbers.
  return { ...guidance, refillDates, previewDay: null, remindedBottle: null, refillReminders: null };
}

function restoreGuidance(guidance) {
  const restored = restoreBottleDates(guidance);
  const { symptoms, ...current } = restored;
  if (!Object.keys(symptoms ?? {}).length) return restored;
  const start = bottleProgress(restored)?.start;
  // Older trackers stored one set of answers for the whole journey.
  return start ? { ...current, symptomsByStart: { [start]: symptoms, ...current.symptomsByStart } } : restored;
}

export function symptomsForBottle(guidance, start) {
  return guidance?.symptomsByStart?.[start] ?? {};
}

export function screeningStatus(answers) {
  const values = safetyQuestions.map(([key]) => answers[key]);
  if (values.includes('yes')) return 'doctor';
  return values.every((answer) => answer === 'no') ? 'clear' : 'unanswered';
}

export function hasCompletedScreening(answers) {
  return safetyQuestions.every(([key]) => answers[key] === 'yes' || answers[key] === 'no');
}

export function phaseForDay(days, timeline) {
  return timeline.findLast(({ fromDay }) => days >= fromDay) ?? timeline[0];
}

export function demoTimeline(product, guidance = initialGuidance) {
  const [firstRefill, secondRefill] = demoRefillDates(guidance);
  const monthTwo = firstRefill ? daysFromStart(guidance.startDate, firstRefill) : bottlePreviewLimit;
  const monthThree = secondRefill ? daysFromStart(guidance.startDate, secondRefill) : Math.min(monthTwo + bottlePreviewLimit, demoReviewDays);
  const earlyMessage = product.drug === 'minoxidil'
    ? 'Extra shedding can happen early on. Everyone responds differently.'
    : 'It’s early. Give your routine time and follow the directions.';
  return [
    { label: 'Month 1', fromDay: 0, text: earlyMessage },
    { label: 'Month 2', fromDay: monthTwo, text: 'Small changes may start to show. Keep following your routine as directed.' },
    { label: 'Month 3', fromDay: monthThree, text: 'By now, you may notice visible results. Check for changes.' },
  ];
}

export function symptomGuidance(answers, reachedReview = false) {
  if (answers.irritation === 'yes' || answers.worsening === 'yes') return 'Stop using it and see a doctor';
  if (reachedReview && answers.noChange === 'yes') return 'If you’re concerned about no visible change, ask a doctor what to expect.';
  return '';
}

function restorePendingRefills(orders) {
  const byId = new Map(orders.map((order) => [order.id, order]));
  for (const order of [...orders].reverse()) {
    if (!order.refillFor || order.refillUseDate !== null) continue;
    const tracker = byId.get(order.refillFor);
    if (!tracker || tracker.refillFor || tracker.productId !== order.productId) continue;
    const guidance = scheduleNextBottle(tracker.guidance);
    if (guidance === tracker.guidance) continue;
    byId.set(tracker.id, { ...tracker, guidance });
    byId.set(order.id, { ...order, refillUseDate: guidance.refillDates.at(-1) });
  }
  return Array.from(byId.values());
}

export function readDemo() {
  try {
    const saved = JSON.parse(localStorage.getItem(demoStorageKey));
    if (!saved) return initialState;
    const { safety = {}, minoxidilSku = null, order, orders } = saved;
    // Preserve routines written by versions with a separate routine tracker.
    const retainedRoutines = Array.isArray(saved.routines) ? { routines: saved.routines } : {};
    if (Array.isArray(orders)) {
      const restoredOrders = orders.filter((item) => Object.hasOwn(catalog, item?.productId))
        .map((item) => ({ ...item, guidance: restoreGuidance(item.guidance ?? initialGuidance) }));
      return { ...retainedRoutines, safety, minoxidilSku, orders: restorePendingRefills(restoredOrders) };
    }
    // Earlier versions saved only the latest order and kept its guidance at the top level.
    const { startDate, prescribedTimeline, symptoms } = { ...initialGuidance, ...saved };
    const migratedOrders = Object.hasOwn(catalog, order?.productId) ? [{
      id: 1,
      productId: order.productId,
      guidance: restoreGuidance({ startDate, prescribedTimeline, symptoms }),
    }] : [];
    return { ...retainedRoutines, safety, minoxidilSku, orders: migratedOrders };
  } catch {
    return initialState;
  }
}
