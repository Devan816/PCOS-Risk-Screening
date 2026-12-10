// Cycle calculation helpers derived from user period & daily symptom logs.

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function parseIsoDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length !== 3) return null;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const d = new Date(year, month, day);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function toIsoDate(dateObj) {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return '';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateObj, days) {
  const copy = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function formatReadableDate(dateOrStr) {
  const d = dateOrStr instanceof Date ? dateOrStr : parseIsoDate(dateOrStr);
  if (!d) return 'Not logged yet';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function computeCycleMetrics(allLogs = [], latestScreening = null) {
  const today = new Date();
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  // Period logs exclude daily check-in only entries (flow_intensity === 'None')
  const periodLogs = (allLogs || [])
    .filter((log) => log && log.start_date && log.flow_intensity !== 'None')
    .slice()
    .sort((a, b) => (a.start_date < b.start_date ? 1 : -1));

  // Screening baseline cycle length if user hasn't logged multiple periods yet
  const screeningBaseline =
    latestScreening?.cycle_length && Number(latestScreening.cycle_length) >= 18
      ? Number(latestScreening.cycle_length)
      : 28;

  // Calculate average cycle length from gaps between consecutive period start dates
  let averageCycleLength = screeningBaseline;
  let isCycleLengthEstimated = true;

  if (periodLogs.length >= 2) {
    const gaps = [];
    for (let i = 0; i < periodLogs.length - 1; i += 1) {
      const newer = parseIsoDate(periodLogs[i].start_date);
      const older = parseIsoDate(periodLogs[i + 1].start_date);
      if (newer && older) {
        const diff = Math.round((newer - older) / MS_PER_DAY);
        if (diff >= 15 && diff <= 90) {
          gaps.push(diff);
        }
      }
    }
    if (gaps.length > 0) {
      averageCycleLength = Math.round(gaps.reduce((sum, g) => sum + g, 0) / gaps.length);
      isCycleLengthEstimated = false;
    }
  }

  const latestPeriod = periodLogs[0] || null;
  const latestStartDate = latestPeriod ? parseIsoDate(latestPeriod.start_date) : null;
  const latestEndDate = latestPeriod ? parseIsoDate(latestPeriod.end_date) : null;

  let bleedingDays = 5;
  if (latestStartDate && latestEndDate) {
    bleedingDays = Math.max(1, Math.min(10, Math.round((latestEndDate - latestStartDate) / MS_PER_DAY) + 1));
  }

  let currentCycleDay = null;
  let estimatedNextPeriodDate = null;
  let daysUntilNextPeriod = null;

  if (latestStartDate) {
    const diffFromStart = Math.round((todayMidnight - latestStartDate) / MS_PER_DAY);
    currentCycleDay = diffFromStart >= 0 ? diffFromStart + 1 : 1;
    estimatedNextPeriodDate = addDays(latestStartDate, averageCycleLength);
    daysUntilNextPeriod = Math.round((estimatedNextPeriodDate - todayMidnight) / MS_PER_DAY);
  }

  // Determine current menstrual phase
  const ovulationDay = Math.max(bleedingDays + 3, averageCycleLength - 14);
  let phase = {
    name: 'Cycle Tracking Ready',
    short: 'Not Started',
    description: 'Log your most recent period start date to unlock daily phase guidance.',
    accent: 'bg-[#FDECEF] text-[#9E4257] border-[#F4C7D0]',
  };

  if (currentCycleDay !== null) {
    const normalizedDay = currentCycleDay;
    if (normalizedDay <= bleedingDays) {
      phase = {
        name: 'Menstrual Phase',
        short: 'Menstrual',
        description: 'Focus on rest, iron-rich warm meals, hydration, and gentle stretching.',
        accent: 'bg-[#FDECEF] text-[#9E4257] border-[#F4C7D0]',
      };
    } else if (normalizedDay < ovulationDay - 2) {
      phase = {
        name: 'Follicular Phase',
        short: 'Follicular',
        description: 'Energy gently rises — great for balanced movement, fresh greens, and planning.',
        accent: 'bg-[#FDF4EA] text-[#9A5B25] border-[#F3DEC3]',
      };
    } else if (normalizedDay <= ovulationDay + 2) {
      phase = {
        name: 'Ovulatory Phase',
        short: 'Ovulatory',
        description: 'Peak hormone transition — stay hydrated and include fiber and antioxidants.',
        accent: 'bg-[#EEF6F0] text-[#2E6B4E] border-[#C9E2D2]',
      };
    } else if (normalizedDay <= averageCycleLength + 7) {
      phase = {
        name: 'Luteal Phase',
        short: 'Luteal',
        description: 'Support calm mood and insulin balance with complex carbs, sleep, and magnesium.',
        accent: 'bg-[#F7EFF4] text-[#7D3F5A] border-[#E8D2DE]',
      };
    } else {
      phase = {
        name: 'Extended Cycle',
        short: 'Extended',
        description: 'Your cycle has passed your typical window. Consider logging updates or a PCOS check.',
        accent: 'bg-[#FEF3EC] text-[#9D4E24] border-[#F5D6C1]',
      };
    }
  }

  // Build calendar date sets (YYYY-MM-DD)
  const loggedPeriodDaySet = new Set();
  const dailyLogDaySet = new Set();

  (allLogs || []).forEach((log) => {
    const s = parseIsoDate(log.start_date);
    const e = parseIsoDate(log.end_date || log.start_date);
    if (!s) return;
    if (log.flow_intensity === 'None') {
      dailyLogDaySet.add(toIsoDate(s));
      return;
    }
    const end = e && e >= s ? e : s;
    const span = Math.min(14, Math.round((end - s) / MS_PER_DAY));
    for (let d = 0; d <= span; d += 1) {
      loggedPeriodDaySet.add(toIsoDate(addDays(s, d)));
    }
    dailyLogDaySet.add(toIsoDate(s));
  });

  const predictedPeriodDaySet = new Set();
  const fertileWindowDaySet = new Set();

  if (latestStartDate) {
    // Predict next 2 cycles for calendar visibility
    for (let cycleIdx = 1; cycleIdx <= 2; cycleIdx += 1) {
      const nextStart = addDays(latestStartDate, averageCycleLength * cycleIdx);
      for (let d = 0; d < bleedingDays; d += 1) {
        predictedPeriodDaySet.add(toIsoDate(addDays(nextStart, d)));
      }
      const ovDay = addDays(nextStart, -14);
      for (let d = -3; d <= 1; d += 1) {
        fertileWindowDaySet.add(toIsoDate(addDays(ovDay, d)));
      }
    }
    // Also include current cycle's fertile window
    const currentOv = addDays(latestStartDate, ovulationDay - 1);
    for (let d = -3; d <= 1; d += 1) {
      fertileWindowDaySet.add(toIsoDate(addDays(currentOv, d)));
    }
  }

  return {
    periodLogs,
    totalLogs: (allLogs || []).length,
    currentCycleDay,
    lastPeriodDate: latestPeriod ? latestPeriod.start_date : null,
    lastPeriodFormatted: latestPeriod ? formatReadableDate(latestPeriod.start_date) : 'Not logged yet',
    bleedingDays,
    averageCycleLength,
    isCycleLengthEstimated,
    estimatedNextPeriodDate,
    estimatedNextPeriodFormatted: estimatedNextPeriodDate
      ? formatReadableDate(estimatedNextPeriodDate)
      : 'Log a period first',
    daysUntilNextPeriod,
    phase,
    loggedPeriodDaySet,
    dailyLogDaySet,
    predictedPeriodDaySet,
    fertileWindowDaySet,
  };
}
