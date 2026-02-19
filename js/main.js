/* ============================
   AGI Doomsday Clock main
   ============================ */

(function () {
  // JST(+09:00) fixed. To switch to month-end, replace with:
  // const TARGET_ISO = '2028-03-31T23:59:59.999+09:00';
  const TARGET_ISO = '2028-03-01T00:00:00+09:00';
  const targetTime = new Date(TARGET_ISO).getTime();

  if (!Number.isFinite(targetTime)) {
    throw new Error(`Invalid TARGET_ISO: ${TARGET_ISO}`);
  }

  // Fix total duration once for stable BPM linkage.
  const totalMs = Math.max(1, targetTime - Date.now());
  const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

  const daysValue = document.getElementById('daysValue');
  const hoursValue = document.getElementById('hoursValue');
  const minutesValue = document.getElementById('minutesValue');
  const secondsValue = document.getElementById('secondsValue');
  const calendarDiff = document.getElementById('calendarDiff');
  const progressBar = document.getElementById('progressBar');
  const statusLabel = document.getElementById('statusLabel');
  const targetLabel = document.getElementById('targetLabel');
  const progressTrack = document.querySelector('.progress-track');
  const soundToggle = document.getElementById('soundToggle');

  window.AGI_CLOCK = Object.freeze({
    TARGET_ISO,
    targetTime,
    totalMs
  });

  if (targetLabel) {
    const fmt = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    targetLabel.textContent = fmt.format(targetTime);
  }

  if (soundToggle) {
    soundToggle.addEventListener('click', async () => {
      const isEnabled = await window.AGI_CLOCK_AUDIO?.toggle?.();
      const on = Boolean(isEnabled);
      soundToggle.setAttribute('aria-pressed', String(on));
      soundToggle.classList.toggle('is-on', on);
      soundToggle.textContent = on ? 'SOUND ON' : 'SOUND OFF';
    });
  }

  function pad2(v) {
    return String(v).padStart(2, '0');
  }

  function splitByMs(remainingMs) {
    const totalSeconds = Math.floor(remainingMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { days, hours, minutes, seconds };
  }

  function toJstParts(ms) {
    const d = new Date(ms + JST_OFFSET_MS);
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
      hour: d.getUTCHours(),
      minute: d.getUTCMinutes(),
      second: d.getUTCSeconds(),
      milli: d.getUTCMilliseconds()
    };
  }

  function daysInMonth(year, month1to12) {
    return new Date(Date.UTC(year, month1to12, 0)).getUTCDate();
  }

  // Calendar difference in JST to avoid timezone drift for "year/month/day" display.
  function calendarDiffJst(fromMs, toMs) {
    if (fromMs >= toMs) {
      return { years: 0, months: 0, days: 0 };
    }

    const from = toJstParts(fromMs);
    const to = toJstParts(toMs);

    let years = to.year - from.year;
    let months = to.month - from.month;
    let days = to.day - from.day;
    let hours = to.hour - from.hour;
    let minutes = to.minute - from.minute;
    let seconds = to.second - from.second;
    let millis = to.milli - from.milli;

    if (millis < 0) {
      millis += 1000;
      seconds -= 1;
    }
    if (seconds < 0) {
      seconds += 60;
      minutes -= 1;
    }
    if (minutes < 0) {
      minutes += 60;
      hours -= 1;
    }
    if (hours < 0) {
      hours += 24;
      days -= 1;
    }
    if (days < 0) {
      let prevMonth = to.month - 1;
      let prevYear = to.year;
      if (prevMonth === 0) {
        prevMonth = 12;
        prevYear -= 1;
      }
      days += daysInMonth(prevYear, prevMonth);
      months -= 1;
    }
    if (months < 0) {
      months += 12;
      years -= 1;
    }

    if (years < 0) {
      return { years: 0, months: 0, days: 0 };
    }
    return { years, months, days };
  }

  function updateDisplay(remainingMs, nowMs) {
    const split = splitByMs(remainingMs);

    if (daysValue) daysValue.textContent = String(split.days);
    if (hoursValue) hoursValue.textContent = pad2(split.hours);
    if (minutesValue) minutesValue.textContent = pad2(split.minutes);
    if (secondsValue) secondsValue.textContent = pad2(split.seconds);

    if (calendarDiff) {
      const cal = calendarDiffJst(nowMs, targetTime);
      calendarDiff.textContent = `${cal.years}年 ${cal.months}ヶ月 ${cal.days}日`;
    }

    const progress = Math.min(1, Math.max(0, 1 - (remainingMs / totalMs)));
    const progressPct = (progress * 100).toFixed(3);

    if (progressBar) progressBar.style.width = `${progressPct}%`;
    if (progressTrack) progressTrack.setAttribute('aria-valuenow', progressPct);
    if (statusLabel) {
      statusLabel.textContent = remainingMs > 0 ? 'カウントダウン中...' : 'ターゲット到達';
    }
  }

  let lastWholeSecond = -1;

  function tick() {
    const now = Date.now();
    const remainingMs = Math.max(0, targetTime - now);

    // DOM updates are throttled to once per second.
    const wholeSecond = Math.floor(remainingMs / 1000);
    if (wholeSecond !== lastWholeSecond) {
      lastWholeSecond = wholeSecond;
      updateDisplay(remainingMs, now);
    }

    // Heartbeat linkage can run every frame.
    window.AGI_CLOCK_AUDIO?.updateCountdown(remainingMs, totalMs);

    requestAnimationFrame(tick);
  }

  tick();
})();
