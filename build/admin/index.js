/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ 223
() {


;// external ["wp","components"]
const external_wp_components_namespaceObject = window["wp"]["components"];
;// external ["wp","element"]
const external_wp_element_namespaceObject = window["wp"]["element"];
;// external ["wp","i18n"]
const external_wp_i18n_namespaceObject = window["wp"]["i18n"];
;// ./src/shared/rules.js
/**
 * Field rules shared by the public form and the builder preview.
 *
 * Mirrors includes/class-fields.php. The PHP side is the authority: every submission is validated
 * on the server again, so these checks only give visitors instant feedback.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Pads a number to two digits.
 * @param n
 */
const pad = n => String(n).padStart(2, '0');

/**
 * Formats a Date as YYYY-MM-DD in local time.
 *
 * @param {Date} date Date.
 * @return {string} ISO date.
 */
function toIsoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Parses a strict YYYY-MM-DD string into a local Date, or null.
 *
 * @param {string} value Value.
 * @return {Date|null} Date.
 */
function parseIsoDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!m) {
    return null;
  }
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return date.getMonth() === Number(m[2]) - 1 ? date : null;
}

/**
 * Resolves a date rule ("", "today", "+7", "-1" or YYYY-MM-DD) to YYYY-MM-DD, or "".
 *
 * @param {string} rule Rule.
 * @return {string} Date or "".
 */
function resolveDateRule(rule) {
  const value = String(rule || '').trim().toLowerCase();
  if (!value) {
    return '';
  }
  if (parseIsoDate(value)) {
    return value;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (value === 'today') {
    return toIsoDate(today);
  }
  if (/^[+-]\d{1,4}$/.test(value)) {
    today.setDate(today.getDate() + Number(value));
    return toIsoDate(today);
  }
  return '';
}

/**
 * Parses HH:MM into minutes after midnight, or null.
 *
 * @param {string} value Value.
 * @return {number|null} Minutes.
 */
function parseTime(value) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/**
 * Minutes after midnight as HH:MM.
 *
 * @param {number} minutes Minutes.
 * @return {string} Time.
 */
function minutesToTime(minutes) {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/**
 * Formats YYYY-MM-DD for people, in the page language.
 *
 * @param {string} value  Date.
 * @param {string} locale BCP 47 locale.
 * @param {Object} opts   Intl options.
 * @return {string} Text.
 */
function formatDate(value, locale, opts = {
  dateStyle: 'long'
}) {
  const date = parseIsoDate(value);
  if (!date) {
    return value || '';
  }
  try {
    return new Intl.DateTimeFormat(locale || undefined, opts).format(date);
  } catch {
    return value;
  }
}

/**
 * Formats HH:MM for people, in the page language.
 *
 * @param {string} value  Time.
 * @param {string} locale Locale.
 * @return {string} Text.
 */
function formatTime(value, locale) {
  const minutes = parseTime(value);
  if (minutes === null) {
    return value || '';
  }
  const date = new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60);
  try {
    return new Intl.DateTimeFormat(locale || undefined, {
      hour: 'numeric',
      minute: '2-digit'
    }).format(date);
  } catch {
    return value;
  }
}

/**
 * Time slots of a time field: from minTime (or 00:00) to maxTime (or 23:59) every timeStep minutes.
 *
 * @param {Object} field Field.
 * @return {string[]} HH:MM values.
 */
function timeSlots(field) {
  const step = Math.max(1, Number(field.timeStep) || 15);
  const start = parseTime(field.minTime) ?? 0;
  const end = parseTime(field.maxTime) ?? 23 * 60 + 59;
  const slots = [];
  for (let m = start; m <= end && slots.length < 1440; m += step) {
    slots.push(minutesToTime(m));
  }
  return slots;
}

/**
 * Whether a date can be chosen in a date or calendar field.
 *
 * @param {Object} field Field.
 * @param {string} iso   YYYY-MM-DD.
 * @return {string} '' when allowed, otherwise the reason ('min', 'max', 'weekend', 'blocked').
 */
function dateBlockReason(field, iso) {
  const min = resolveDateRule(field.minDate);
  const max = resolveDateRule(field.maxDate);
  if (min && iso < min) {
    return 'min';
  }
  if (max && iso > max) {
    return 'max';
  }
  const date = parseIsoDate(iso);
  if (field.disableWeekends && date && (date.getDay() === 0 || date.getDay() === 6)) {
    return 'weekend';
  }
  if ((field.disabledDates || []).includes(iso)) {
    return 'blocked';
  }
  return '';
}

/**
 * Whether one condition passes.
 *
 * @param {Object} condition Condition.
 * @param {Object} values    Values.
 * @return {boolean} Pass.
 */
function conditionPasses(condition, values) {
  const raw = values?.[condition.field];
  const actual = Array.isArray(raw) ? raw.join(',') : String(raw ?? '');
  const expected = String(condition.value ?? '');
  switch (condition.operator) {
    case 'not_equals':
      return actual !== expected;
    case 'contains':
      return actual.includes(expected);
    case 'not_empty':
      return actual.trim() !== '';
    case 'empty':
      return actual.trim() === '';
    default:
      return actual === expected;
  }
}

/**
 * Whether a field is shown: all of its conditions must pass.
 *
 * @param {Object} field  Field.
 * @param {Object} values Values.
 * @return {boolean} Visible.
 */
function isVisible(field, values) {
  return (field.conditions || []).every(c => conditionPasses(c, values));
}

/**
 * Steps with their visible fields; steps with no visible field are skipped.
 *
 * @param {Array}  steps  Steps.
 * @param {Object} values Values.
 * @return {Array} Steps.
 */
function visibleSteps(steps, values) {
  return (steps || []).map(step => ({
    ...step,
    fields: (step.fields || []).filter(f => isVisible(f, values))
  })).filter(step => step.fields.length > 0);
}

/**
 * Validates one value. Returns an error message or ''.
 *
 * @param {Object} field  Field.
 * @param {*}      value  Value.
 * @param {string} label  Label used in messages.
 * @param {string} locale Locale for dates and times.
 * @return {string} Message.
 */
function validateValue(field, value, label, locale) {
  const empty = Array.isArray(value) ? value.length === 0 : String(value ?? '').trim() === '';
  if (empty) {
    /* translators: %s: field label. */
    return field.required ? (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%s is required.', 'md-codeworks-form-builder'), label) : '';
  }
  switch (field.type) {
    case 'email':
      /* translators: %s: field label. */
      return EMAIL.test(String(value)) ? '' : (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%s must be a valid email address.', 'md-codeworks-form-builder'), label);
    case 'number':
      /* translators: %s: field label. */
      return Number.isFinite(Number(value)) ? '' : (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%s must be a number.', 'md-codeworks-form-builder'), label);
    case 'file':
      return value.length > Math.max(1, field.multiple ? field.maxFiles : 1) ? /* translators: %s: field label. */
      (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('Too many files for %s.', 'md-codeworks-form-builder'), label) : '';
    case 'date':
    case 'calendar':
      {
        if (!parseIsoDate(value)) {
          /* translators: %s: field label. */
          return (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%s must be a valid date.', 'md-codeworks-form-builder'), label);
        }
        const reason = dateBlockReason(field, value);
        if (reason === 'min') {
          /* translators: 1: field label, 2: earliest date. */
          return (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%1$s must be on or after %2$s.', 'md-codeworks-form-builder'), label, formatDate(resolveDateRule(field.minDate), locale));
        }
        if (reason === 'max') {
          /* translators: 1: field label, 2: latest date. */
          return (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%1$s must be on or before %2$s.', 'md-codeworks-form-builder'), label, formatDate(resolveDateRule(field.maxDate), locale));
        }
        if (reason === 'weekend') {
          /* translators: %s: field label. */
          return (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%s cannot be on a weekend.', 'md-codeworks-form-builder'), label);
        }
        if (reason === 'blocked') {
          /* translators: %s: field label. */
          return (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('The chosen date for %s is not available.', 'md-codeworks-form-builder'), label);
        }
        return '';
      }
    case 'time':
      {
        const minutes = parseTime(value);
        if (minutes === null) {
          /* translators: %s: field label. */
          return (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%s must be a valid time.', 'md-codeworks-form-builder'), label);
        }
        const min = parseTime(field.minTime);
        const max = parseTime(field.maxTime);
        if (min !== null && minutes < min) {
          /* translators: 1: field label, 2: earliest time. */
          return (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%1$s must be at or after %2$s.', 'md-codeworks-form-builder'), label, formatTime(field.minTime, locale));
        }
        if (max !== null && minutes > max) {
          /* translators: 1: field label, 2: latest time. */
          return (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%1$s must be at or before %2$s.', 'md-codeworks-form-builder'), label, formatTime(field.maxTime, locale));
        }
        const step = Math.max(1, Number(field.timeStep) || 1);
        if (step > 1 && (minutes - (min ?? 0)) % step !== 0) {
          /* translators: 1: field label, 2: number of minutes. */
          return (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%1$s must be in steps of %2$d minutes.', 'md-codeworks-form-builder'), label, step);
        }
        return '';
      }
    default:
      return '';
  }
}

/**
 * Validates a top-level field, including the rows of a repeater.
 *
 * @param {Object} field  Field.
 * @param {*}      value  Value.
 * @param {Object} values All values.
 * @param {string} locale Locale.
 * @return {string} Message.
 */
function validateField(field, value, values, locale) {
  if (!isVisible(field, values)) {
    return '';
  }
  const label = field.label || field.name;
  const message = validateValue(field, value, label, locale);
  if (message || field.type !== 'repeater') {
    return message;
  }
  const rows = Array.isArray(value) ? value : [];
  for (let i = 0; i < rows.length; i++) {
    for (const sub of field.subFields || []) {
      if (!isVisible(sub, {
        ...values,
        ...rows[i]
      })) {
        continue;
      }
      /* translators: 1: repeater label, 2: row number, 3: sub-field label. */
      const subLabel = (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%1$s (row %2$d): %3$s', 'md-codeworks-form-builder'), label, i + 1, sub.label || sub.name);
      const subMessage = validateValue(sub, rows[i][sub.name], subLabel, locale);
      if (subMessage) {
        return subMessage;
      }
    }
  }
  return '';
}
;// external "ReactJSXRuntime"
const external_ReactJSXRuntime_namespaceObject = window["ReactJSXRuntime"];
;// ./src/frontend/icons.jsx

/**
 * Small inline SVG icons (24×24, stroke based) used by the public form.
 */

const PATHS = {
  calendar: 'M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  clock: 'M12 7v5l3 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  chevronLeft: 'M15 18l-6-6 6-6',
  chevronRight: 'M9 18l6-6-6-6',
  chevronDown: 'M6 9l6 6 6-6',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5',
  close: 'M18 6L6 18M6 6l12 12',
  trash: 'M3 6h18M8 6V4h8v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14',
  plus: 'M12 5v14M5 12h14',
  alert: 'M12 8v5M12 16.5v.5M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  check: 'M5 12.5l4.5 4.5L19 7',
  arrowLeft: 'M19 12H5M11 18l-6-6 6-6',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z'
};

/**
 * Renders an icon. Decorative: hidden from screen readers.
 *
 * @param {Object} props      Props.
 * @param {string} props.name Icon name.
 */
function Icon({
  name
}) {
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("svg", {
    className: `mdcwfb-icon mdcwfb-icon--${name}`,
    viewBox: "0 0 24 24",
    width: "18",
    height: "18",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    focusable: "false",
    children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("path", {
      d: PATHS[name] || ''
    })
  });
}
;// ./src/frontend/fields.jsx
/**
 * Field inputs of the public form: text-like inputs, choices, date, time, calendar, file and repeater.
 */





/**
 * Settings passed from PHP (week start and locale).
 *
 * @return {{startOfWeek: number, locale: string}} Settings.
 */

function pageSettings() {
  const g = window.MDCWFB || window.MDCWFBAdmin || {};
  return {
    startOfWeek: Number(g.startOfWeek) || 0,
    locale: g.locale || document.documentElement.lang || undefined
  };
}

/* ------------------------------------------------------------------ */
/* Calendar                                                           */
/* ------------------------------------------------------------------ */

/**
 * Inline month calendar. Arrow keys move the focus, Enter or Space picks a day.
 *
 * @param {Object}   props          Props.
 * @param {Object}   props.field    Field.
 * @param {string}   props.id       Element ID.
 * @param {string}   props.value    YYYY-MM-DD.
 * @param {Function} props.onChange Change handler.
 * @param {boolean}  props.invalid  Error state.
 */
function Calendar({
  field,
  id,
  value,
  onChange,
  invalid
}) {
  const {
    startOfWeek,
    locale
  } = pageSettings();
  const selected = parseIsoDate(value);
  const min = resolveDateRule(field.minDate);
  const initial = selected || parseIsoDate(min) || new Date();
  const [view, setView] = (0,external_wp_element_namespaceObject.useState)({
    y: initial.getFullYear(),
    m: initial.getMonth()
  });
  const [focused, setFocused] = (0,external_wp_element_namespaceObject.useState)(value || toIsoDate(initial));
  const gridRef = (0,external_wp_element_namespaceObject.useRef)(null);
  const today = toIsoDate(new Date());
  const monthLabel = (0,external_wp_element_namespaceObject.useMemo)(() => {
    try {
      return new Intl.DateTimeFormat(locale, {
        month: 'long',
        year: 'numeric'
      }).format(new Date(view.y, view.m, 1));
    } catch {
      return `${view.m + 1}/${view.y}`;
    }
  }, [view, locale]);
  const weekdays = (0,external_wp_element_namespaceObject.useMemo)(() => {
    const names = [];
    for (let i = 0; i < 7; i++) {
      const day = (startOfWeek + i) % 7;
      // 2023-01-01 was a Sunday.
      const date = new Date(2023, 0, 1 + day);
      let short;
      let long;
      try {
        short = new Intl.DateTimeFormat(locale, {
          weekday: 'short'
        }).format(date);
        long = new Intl.DateTimeFormat(locale, {
          weekday: 'long'
        }).format(date);
      } catch {
        short = long = String(day);
      }
      names.push({
        short,
        long
      });
    }
    return names;
  }, [startOfWeek, locale]);
  const cells = (0,external_wp_element_namespaceObject.useMemo)(() => {
    const first = new Date(view.y, view.m, 1);
    const offset = (first.getDay() - startOfWeek + 7) % 7;
    const days = new Date(view.y, view.m + 1, 0).getDate();
    const list = [];
    for (let i = 0; i < offset; i++) {
      list.push(null);
    }
    for (let d = 1; d <= days; d++) {
      list.push(toIsoDate(new Date(view.y, view.m, d)));
    }
    return list;
  }, [view, startOfWeek]);
  const shiftMonth = delta => {
    const next = new Date(view.y, view.m + delta, 1);
    setView({
      y: next.getFullYear(),
      m: next.getMonth()
    });
    setFocused(toIsoDate(next));
  };
  const moveFocus = (iso, deltaDays) => {
    const date = parseIsoDate(iso);
    date.setDate(date.getDate() + deltaDays);
    const next = toIsoDate(date);
    setFocused(next);
    if (date.getMonth() !== view.m || date.getFullYear() !== view.y) {
      setView({
        y: date.getFullYear(),
        m: date.getMonth()
      });
    }
    window.requestAnimationFrame(() => {
      gridRef.current?.querySelector(`[data-date="${next}"]`)?.focus();
    });
  };
  const onKeyDown = (event, iso) => {
    const keys = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7
    };
    if (keys[event.key] !== undefined) {
      event.preventDefault();
      moveFocus(iso, keys[event.key]);
    }
  };
  const prevDisabled = min && toIsoDate(new Date(view.y, view.m, 0)) < min;
  const max = resolveDateRule(field.maxDate);
  const nextDisabled = max && toIsoDate(new Date(view.y, view.m + 1, 1)) > max;
  const focusInMonth = cells.includes(focused) ? focused : cells.find(c => c && !dateBlockReason(field, c)) || cells.find(Boolean);
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: `mdcwfb-calendar${invalid ? ' is-invalid' : ''}`,
    id: id,
    children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-calendar__head",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("button", {
        type: "button",
        className: "mdcwfb-calendar__nav",
        onClick: () => shiftMonth(-1),
        disabled: !!prevDisabled,
        "aria-label": (0,external_wp_i18n_namespaceObject.__)('Previous month', 'md-codeworks-form-builder'),
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
          name: "chevronLeft"
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("strong", {
        className: "mdcwfb-calendar__month",
        "aria-live": "polite",
        children: monthLabel
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("button", {
        type: "button",
        className: "mdcwfb-calendar__nav",
        onClick: () => shiftMonth(1),
        disabled: !!nextDisabled,
        "aria-label": (0,external_wp_i18n_namespaceObject.__)('Next month', 'md-codeworks-form-builder'),
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
          name: "chevronRight"
        })
      })]
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-calendar__grid",
      role: "grid",
      ref: gridRef,
      "aria-labelledby": `${id}-label`,
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
        className: "mdcwfb-calendar__row",
        role: "row",
        children: weekdays.map(day => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
          role: "columnheader",
          className: "mdcwfb-calendar__weekday",
          title: day.long,
          children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("abbr", {
            title: day.long,
            children: day.short
          })
        }, day.long))
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
        className: "mdcwfb-calendar__days",
        role: "row",
        children: cells.map((iso, index) => {
          if (!iso) {
            return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
              className: "mdcwfb-calendar__blank",
              role: "gridcell"
            }, `blank-${index}`);
          }
          const blocked = dateBlockReason(field, iso);
          const isSelected = iso === value;
          const classes = ['mdcwfb-calendar__day', isSelected && 'is-selected', iso === today && 'is-today', blocked && 'is-disabled'].filter(Boolean).join(' ');
          return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            role: "gridcell",
            "aria-selected": isSelected,
            children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("button", {
              type: "button",
              className: classes,
              "data-date": iso,
              tabIndex: iso === focusInMonth ? 0 : -1,
              disabled: !!blocked,
              "aria-pressed": isSelected,
              "aria-label": formatDate(iso, pageSettings().locale, {
                dateStyle: 'full'
              }),
              onClick: () => onChange(iso),
              onFocus: () => setFocused(iso),
              onKeyDown: event => onKeyDown(event, iso),
              children: Number(iso.slice(8))
            })
          }, iso);
        })
      })]
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-calendar__foot",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
        name: "calendar"
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
        children: value ? formatDate(value, locale, {
          dateStyle: 'full'
        }) : (0,external_wp_i18n_namespaceObject.__)('No date selected', 'md-codeworks-form-builder')
      }), value && !field.required && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("button", {
        type: "button",
        className: "mdcwfb-link",
        onClick: () => onChange(''),
        children: (0,external_wp_i18n_namespaceObject.__)('Clear', 'md-codeworks-form-builder')
      })]
    })]
  });
}

/* ------------------------------------------------------------------ */
/* Files                                                              */
/* ------------------------------------------------------------------ */

/**
 * Drop zone with a list of chosen files.
 *
 * @param {Object}   props          Props.
 * @param {Object}   props.field    Field.
 * @param {string}   props.id       ID.
 * @param {File[]}   props.value    Files.
 * @param {Function} props.onChange Change.
 * @param {Object}   props.aria     Aria attributes.
 */
function FileInput({
  field,
  id,
  value,
  onChange,
  aria
}) {
  const files = Array.isArray(value) ? value : [];
  const [over, setOver] = (0,external_wp_element_namespaceObject.useState)(false);
  const inputRef = (0,external_wp_element_namespaceObject.useRef)(null);
  const max = field.multiple ? Math.max(1, Number(field.maxFiles) || 1) : 1;
  const types = String(field.allowedTypes || '').split(',').map(t => t.trim()).filter(Boolean);
  const add = list => {
    const allowed = Array.from(list || []).filter(file => {
      const ext = file.name.split('.').pop().toLowerCase();
      return !types.length || types.includes(ext);
    });
    onChange((field.multiple ? [...files, ...allowed] : allowed).slice(0, max));
  };
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-files",
    children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("label", {
      htmlFor: id,
      className: `mdcwfb-dropzone${over ? ' is-over' : ''}`,
      onDragOver: e => {
        e.preventDefault();
        setOver(true);
      },
      onDragLeave: () => setOver(false),
      onDrop: e => {
        e.preventDefault();
        setOver(false);
        add(e.dataTransfer.files);
      },
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
        className: "mdcwfb-dropzone__icon",
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
          name: "upload"
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("span", {
        className: "mdcwfb-dropzone__text",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("strong", {
          children: (0,external_wp_i18n_namespaceObject.__)('Choose a file', 'md-codeworks-form-builder')
        }), ' ', (0,external_wp_i18n_namespaceObject.__)('or drag it here', 'md-codeworks-form-builder')]
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("span", {
        className: "mdcwfb-dropzone__hint",
        children: [types.length ? types.join(', ').toUpperCase() : '', types.length && max > 1 ? ' · ' : '', max > 1 ? (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject._n)('up to %d file', 'up to %d files', max, 'md-codeworks-form-builder'), max) : '']
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("input", {
        ref: inputRef,
        id: id,
        type: "file",
        className: "mdcwfb-sr-only",
        multiple: max > 1,
        accept: types.map(t => `.${t}`).join(','),
        onChange: e => {
          add(e.target.files);
          e.target.value = '';
        },
        ...aria
      })]
    }), files.length > 0 && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("ul", {
      className: "mdcwfb-file-list",
      children: files.map((file, index) => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("li", {
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
          name: "file"
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
          className: "mdcwfb-file-list__name",
          children: file.name
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("span", {
          className: "mdcwfb-file-list__size",
          children: [Math.max(1, Math.round(file.size / 1024)), ' ', "KB"]
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("button", {
          type: "button",
          className: "mdcwfb-icon-button",
          onClick: () => onChange(files.filter((_, i) => i !== index))
          /* translators: %s: file name. */,
          "aria-label": (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('Remove %s', 'md-codeworks-form-builder'), file.name),
          children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
            name: "close"
          })
        })]
      }, `${file.name}-${index}`))
    })]
  });
}

/* ------------------------------------------------------------------ */
/* Inputs                                                             */
/* ------------------------------------------------------------------ */

/**
 * One input, by field type.
 *
 * @param {Object}   props          Props.
 * @param {Object}   props.field    Field.
 * @param {string}   props.id       ID.
 * @param {*}        props.value    Value.
 * @param {Function} props.onChange Change (value).
 * @param {boolean}  props.invalid  Error state.
 * @param {string}   props.describe aria-describedby.
 */
function Input({
  field,
  id,
  value,
  onChange,
  invalid,
  describe
}) {
  const aria = {
    'aria-invalid': invalid || undefined,
    'aria-describedby': describe || undefined,
    'aria-required': field.required || undefined
  };
  const common = {
    id,
    name: field.name,
    className: 'mdcwfb-input',
    placeholder: field.placeholder || undefined,
    value: value ?? '',
    onChange: e => onChange(e.target.value),
    ...aria
  };
  const options = (field.options || []).filter(Boolean);
  switch (field.type) {
    case 'textarea':
      return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("textarea", {
        ...common,
        rows: 5
      });
    case 'select':
      return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-select",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("select", {
          ...common,
          placeholder: undefined,
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("option", {
            value: "",
            children: field.placeholder || (0,external_wp_i18n_namespaceObject.__)('Select an option', 'md-codeworks-form-builder')
          }), options.map(option => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("option", {
            value: option,
            children: option
          }, option))]
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
          name: "chevronDown"
        })]
      });
    case 'radio':
    case 'checkbox':
      {
        const isCheckbox = field.type === 'checkbox';
        const current = isCheckbox ? Array.isArray(value) ? value : [] : value;
        return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
          className: "mdcwfb-choices",
          role: isCheckbox ? 'group' : 'radiogroup',
          "aria-labelledby": `${id}-label`,
          ...aria,
          children: options.map((option, index) => {
            const checked = isCheckbox ? current.includes(option) : current === option;
            return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("label", {
              className: `mdcwfb-choice${checked ? ' is-checked' : ''}`,
              htmlFor: `${id}-${index}`,
              children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("input", {
                id: `${id}-${index}`,
                type: field.type,
                name: isCheckbox ? `${field.name}[]` : field.name,
                value: option,
                checked: checked,
                onChange: e => {
                  if (!isCheckbox) {
                    onChange(option);
                    return;
                  }
                  onChange(e.target.checked ? [...current, option] : current.filter(item => item !== option));
                }
              }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
                className: `mdcwfb-choice__mark mdcwfb-choice__mark--${field.type}`,
                "aria-hidden": "true"
              }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
                className: "mdcwfb-choice__label",
                children: option
              })]
            }, option);
          })
        });
      }
    case 'date':
      return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-affix",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("input", {
          ...common,
          type: "date",
          min: resolveDateRule(field.minDate) || undefined,
          max: resolveDateRule(field.maxDate) || undefined
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
          name: "calendar"
        })]
      });
    case 'time':
      {
        const step = Math.max(1, Number(field.timeStep) || 15);
        if (step >= 5) {
          const {
            locale
          } = pageSettings();
          return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
            className: "mdcwfb-select mdcwfb-affix",
            children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("select", {
              ...common,
              placeholder: undefined,
              children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("option", {
                value: "",
                children: field.placeholder || (0,external_wp_i18n_namespaceObject.__)('Select a time', 'md-codeworks-form-builder')
              }), timeSlots(field).map(slot => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("option", {
                value: slot,
                children: formatTime(slot, locale)
              }, slot))]
            }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
              name: "clock"
            })]
          });
        }
        return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
          className: "mdcwfb-affix",
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("input", {
            ...common,
            type: "time",
            step: step * 60,
            min: field.minTime || undefined,
            max: field.maxTime || undefined
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
            name: "clock"
          })]
        });
      }
    case 'calendar':
      return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Calendar, {
        field: field,
        id: id,
        value: value,
        onChange: onChange,
        invalid: invalid
      });
    case 'file':
      return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(FileInput, {
        field: field,
        id: id,
        value: value,
        onChange: onChange,
        aria: aria
      });
    case 'number':
      return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("input", {
        ...common,
        type: "number",
        inputMode: "decimal"
      });
    case 'email':
      return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("input", {
        ...common,
        type: "email",
        autoComplete: "email"
      });
    case 'tel':
      return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("input", {
        ...common,
        type: "tel",
        autoComplete: "tel"
      });
    default:
      return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("input", {
        ...common,
        type: "text"
      });
  }
}

/**
 * Repeater: rows of sub-fields.
 *
 * @param {Object}   props          Props.
 * @param {Object}   props.field    Field.
 * @param {string}   props.id       ID prefix.
 * @param {Array}    props.value    Rows.
 * @param {Object}   props.values   All values (for conditions).
 * @param {Function} props.onChange Change (rows).
 */
function Repeater({
  field,
  id,
  value,
  values,
  onChange
}) {
  const rows = Array.isArray(value) && value.length ? value : [{}];
  const update = (index, name, next) => {
    const copy = rows.map(row => ({
      ...row
    }));
    copy[index][name] = next;
    onChange(copy);
  };
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-repeater",
    children: [rows.map((row, index) => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-repeater__row",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-repeater__head",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
          className: "mdcwfb-repeater__badge",
          children: (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('#%d', 'md-codeworks-form-builder'), index + 1)
        }), rows.length > 1 && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("button", {
          type: "button",
          className: "mdcwfb-icon-button",
          onClick: () => onChange(rows.filter((_, i) => i !== index))
          /* translators: %d: row number. */,
          "aria-label": (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('Remove row %d', 'md-codeworks-form-builder'), index + 1),
          children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
            name: "trash"
          })
        })]
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
        className: "mdcwfb-grid",
        children: (field.subFields || []).map(sub => isVisible(sub, {
          ...values,
          ...row
        }) ? /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(FieldShell, {
          field: sub,
          id: `${id}-${index}-${sub.name}`,
          value: row[sub.name],
          onChange: next => update(index, sub.name, next)
        }, sub.id) : null)
      })]
    }, index)), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("button", {
      type: "button",
      className: "mdcwfb-button mdcwfb-button--ghost",
      onClick: () => onChange([...rows, {}]),
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
        name: "plus"
      }), (0,external_wp_i18n_namespaceObject.__)('Add another', 'md-codeworks-form-builder')]
    })]
  });
}

/**
 * Label, help text, input and error of one field.
 *
 * @param {Object}   props          Props.
 * @param {Object}   props.field    Field.
 * @param {string}   props.id       ID.
 * @param {*}        props.value    Value.
 * @param {string}   props.error    Error.
 * @param {Object}   props.values   All values.
 * @param {Function} props.onChange Change (value).
 */
function FieldShell({
  field,
  id,
  value,
  error,
  values = {},
  onChange
}) {
  const helpId = field.description ? `${id}-help` : '';
  const errorId = error ? `${id}-error` : '';
  const grouped = ['radio', 'checkbox', 'calendar', 'repeater'].includes(field.type);
  const labelText = /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)(external_ReactJSXRuntime_namespaceObject.Fragment, {
    children: [field.label, field.required && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
      className: "mdcwfb-required",
      "aria-hidden": "true",
      children: "*"
    })]
  });
  const width = field.width === 'half' && !['calendar', 'repeater'].includes(field.type) ? 'half' : 'full';
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: `mdcwfb-field mdcwfb-field--${field.type} mdcwfb-field--${width}${error ? ' has-error' : ''}`,
    "data-field": field.name,
    children: [grouped ? /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
      id: `${id}-label`,
      className: `mdcwfb-label${field.hideLabel ? ' mdcwfb-sr-only' : ''}`,
      children: labelText
    }) : /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("label", {
      id: `${id}-label`,
      htmlFor: id,
      className: `mdcwfb-label${field.hideLabel ? ' mdcwfb-sr-only' : ''}`,
      children: labelText
    }), field.description && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("p", {
      id: helpId,
      className: "mdcwfb-help",
      children: field.description
    }), field.type === 'repeater' ? /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Repeater, {
      field: field,
      id: id,
      value: value,
      values: values,
      onChange: onChange
    }) : /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Input, {
      field: field,
      id: id,
      value: value,
      onChange: onChange,
      invalid: !!error,
      describe: [helpId, errorId].filter(Boolean).join(' ')
    }), error && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("p", {
      id: errorId,
      className: "mdcwfb-error",
      role: "alert",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
        name: "alert"
      }), error]
    })]
  });
}
;// ./src/frontend/form.jsx
/* unused harmony import specifier */ var useState;
/* unused harmony import specifier */ var useRef;
/* unused harmony import specifier */ var useMemo;
/* unused harmony import specifier */ var useEffect;
/* unused harmony import specifier */ var createPortal;
/* unused harmony import specifier */ var __;
/* unused harmony import specifier */ var form_Icon;
/* unused harmony import specifier */ var _jsxs;
/* unused harmony import specifier */ var _Fragment;
/* unused harmony import specifier */ var _jsx;
/**
 * The public form: steps, validation, reCAPTCHA, submission and the popup mode.
 * FormView is also used by the builder's Preview tab (with preview = true, nothing is sent).
 */






let instance = 0;

/**
 * Google reCAPTCHA v2 checkbox. The Google script is loaded only when a form that uses it is shown.
 *
 * @param {Object}   props         Props.
 * @param {string}   props.siteKey Site key.
 * @param {Function} props.onToken Token callback.
 */
function Recaptcha({
  siteKey,
  onToken
}) {
  const ref = (0,external_wp_element_namespaceObject.useRef)(null);
  const widget = (0,external_wp_element_namespaceObject.useRef)(null);
  (0,external_wp_element_namespaceObject.useEffect)(() => {
    let timer;
    const render = () => {
      if (!window.grecaptcha?.render || !ref.current || widget.current !== null) {
        return widget.current !== null;
      }
      widget.current = window.grecaptcha.render(ref.current, {
        sitekey: siteKey,
        callback: onToken,
        'expired-callback': () => onToken(''),
        'error-callback': () => onToken('')
      });
      return true;
    };
    if (!document.getElementById('mdcwfb-recaptcha-api')) {
      const script = document.createElement('script');
      script.id = 'mdcwfb-recaptcha-api';
      script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    if (!render()) {
      timer = window.setInterval(() => render() && window.clearInterval(timer), 250);
    }
    return () => window.clearInterval(timer);
  }, [siteKey, onToken]);
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
    className: "mdcwfb-recaptcha",
    ref: ref
  });
}

/**
 * Step indicator.
 *
 * @param {Object} props       Props.
 * @param {Array}  props.steps Visible steps.
 * @param {number} props.index Current index.
 */
function Progress({
  steps,
  index
}) {
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-progress",
    children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("ol", {
      className: "mdcwfb-steps",
      children: steps.map((step, i) => {
        const state = i < index ? 'is-done' : i === index ? 'is-current' : '';
        return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("li", {
          className: `mdcwfb-steps__item ${state}`,
          "aria-current": i === index ? 'step' : undefined,
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-steps__dot",
            children: i < index ? /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
              name: "check"
            }) : i + 1
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-steps__label",
            children: step.title
          })]
        }, step.id);
      })
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
      className: "mdcwfb-progress__bar",
      "aria-hidden": "true",
      children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
        style: {
          width: `${(index + 1) / steps.length * 100}%`
        }
      })
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("p", {
      className: "mdcwfb-sr-only",
      "aria-live": "polite",
      children: (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('Step %1$d of %2$d: %3$s', 'md-codeworks-form-builder'), index + 1, steps.length, steps[index]?.title || '')
    })]
  });
}

/**
 * The form itself.
 *
 * @param {Object}   props           Props.
 * @param {Object}   props.data      Data printed by the shortcode.
 * @param {boolean}  props.preview   Builder preview: no submission.
 * @param {Function} props.onDone    Called after a successful submission.
 * @param {string}   props.headingId ID of the title (for the popup's aria-labelledby).
 */
function FormView({
  data,
  preview = false,
  onDone,
  headingId
}) {
  const config = data.formConfig || {};
  const settings = config.settings || {};
  const {
    locale
  } = pageSettings();
  const uid = (0,external_wp_element_namespaceObject.useMemo)(() => `mdcwfb-${data.formId || 'preview'}-${++instance}`, [data.formId]);
  const [values, setValues] = (0,external_wp_element_namespaceObject.useState)({});
  const [errors, setErrors] = (0,external_wp_element_namespaceObject.useState)({});
  const [index, setIndex] = (0,external_wp_element_namespaceObject.useState)(0);
  const [status, setStatus] = (0,external_wp_element_namespaceObject.useState)(null);
  const [sending, setSending] = (0,external_wp_element_namespaceObject.useState)(false);
  const [token, setToken] = (0,external_wp_element_namespaceObject.useState)('');
  const [honeypot, setHoneypot] = (0,external_wp_element_namespaceObject.useState)('');
  const formRef = (0,external_wp_element_namespaceObject.useRef)(null);
  const steps = visibleSteps(config.steps, values);
  const step = steps[Math.min(index, Math.max(0, steps.length - 1))] || {
    fields: []
  };
  const isLast = index >= steps.length - 1;
  const onToken = (0,external_wp_element_namespaceObject.useCallback)(value => setToken(value), []);
  (0,external_wp_element_namespaceObject.useEffect)(() => {
    if (index > steps.length - 1) {
      setIndex(Math.max(0, steps.length - 1));
    }
  }, [steps.length, index]);
  const setValue = (name, value) => {
    setValues(prev => ({
      ...prev,
      [name]: value
    }));
    setErrors(prev => prev[name] ? {
      ...prev,
      [name]: ''
    } : prev);
  };
  const focusFirstError = () => {
    window.requestAnimationFrame(() => {
      const el = formRef.current?.querySelector('.has-error input, .has-error select, .has-error textarea, .has-error button');
      el?.focus();
    });
  };
  const validateStep = () => {
    const next = {};
    step.fields.forEach(field => {
      const message = validateField(field, values[field.name], values, locale);
      if (message) {
        next[field.name] = message;
      }
    });
    setErrors(next);
    if (Object.keys(next).length) {
      focusFirstError();
      return false;
    }
    return true;
  };
  const scrollTop = () => {
    const top = formRef.current?.closest('.mdcwfb-card');
    if (top && top.getBoundingClientRect().top < 0) {
      top.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  };
  const goNext = () => {
    if (validateStep()) {
      setIndex(i => Math.min(steps.length - 1, i + 1));
      setStatus(null);
      scrollTop();
    }
  };
  const reset = () => {
    setValues({});
    setErrors({});
    setIndex(0);
    setToken('');
    setStatus(null);
  };
  const submit = async event => {
    event.preventDefault();
    if (!isLast) {
      goNext();
      return;
    }
    if (!validateStep()) {
      return;
    }
    if (preview) {
      setStatus({
        type: 'success',
        message: (0,external_wp_i18n_namespaceObject.__)('Preview only: nothing was sent.', 'md-codeworks-form-builder')
      });
      return;
    }
    if (settings.enableRecaptcha && !token) {
      setStatus({
        type: 'error',
        message: (0,external_wp_i18n_namespaceObject.__)('Please confirm that you are not a robot.', 'md-codeworks-form-builder')
      });
      return;
    }
    const body = new window.FormData();
    const plain = {};
    (config.steps || []).forEach(s => (s.fields || []).forEach(field => {
      const value = values[field.name];
      if (field.type === 'file') {
        (Array.isArray(value) ? value : []).forEach(file => body.append(`files[${field.name}][]`, file));
      } else if (value !== undefined) {
        plain[field.name] = value;
      }
    }));
    body.append('action', 'mdcwfb_submit');
    body.append('nonce', window.MDCWFB?.nonce || '');
    body.append('formId', String(data.formId));
    body.append('values', JSON.stringify(plain));
    body.append('recaptcha', token);
    body.append('mdcwfb_hp', honeypot);
    setSending(true);
    setStatus(null);
    try {
      const response = await window.fetch(window.MDCWFB.ajaxUrl, {
        method: 'POST',
        credentials: 'same-origin',
        body
      });
      const result = await response.json();
      if (!result.success) {
        const serverErrors = result.data?.errors || {};
        setErrors(serverErrors);
        // Jump back to the first step that holds an error.
        const errorStep = steps.findIndex(s => s.fields.some(f => serverErrors[f.name]));
        if (errorStep >= 0) {
          setIndex(errorStep);
        }
        setStatus({
          type: 'error',
          message: result.data?.message || (0,external_wp_i18n_namespaceObject.__)('Something went wrong. Please try again.', 'md-codeworks-form-builder')
        });
        window.grecaptcha?.reset?.();
        setToken('');
        focusFirstError();
        return;
      }
      setStatus({
        type: 'done',
        message: result.data?.message || settings.successMessage
      });
      onDone?.();
    } catch {
      setStatus({
        type: 'error',
        message: (0,external_wp_i18n_namespaceObject.__)('Network error. Please check your connection and try again.', 'md-codeworks-form-builder')
      });
    } finally {
      setSending(false);
    }
  };
  const title = data.showTitle !== false && data.title ? /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("h2", {
    className: "mdcwfb-title",
    id: headingId,
    children: data.title
  }) : null;
  if (status?.type === 'done') {
    return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-success",
      role: "status",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
        className: "mdcwfb-success__icon",
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
          name: "check"
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("h2", {
        className: "mdcwfb-title",
        id: headingId,
        children: (0,external_wp_i18n_namespaceObject.__)('Thank you!', 'md-codeworks-form-builder')
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("p", {
        children: status.message
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("button", {
        type: "button",
        className: "mdcwfb-button mdcwfb-button--ghost",
        onClick: reset,
        children: (0,external_wp_i18n_namespaceObject.__)('Send another response', 'md-codeworks-form-builder')
      })]
    });
  }
  if (!steps.length) {
    return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)(external_ReactJSXRuntime_namespaceObject.Fragment, {
      children: [title, /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("p", {
        className: "mdcwfb-alert",
        children: (0,external_wp_i18n_namespaceObject.__)('This form has no fields yet.', 'md-codeworks-form-builder')
      })]
    });
  }
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)(external_ReactJSXRuntime_namespaceObject.Fragment, {
    children: [title, steps.length > 1 && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Progress, {
      steps: steps,
      index: index
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("form", {
      ref: formRef,
      className: "mdcwfb-form",
      onSubmit: submit,
      noValidate: true,
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
        className: "mdcwfb-grid",
        children: step.fields.map(field => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(FieldShell, {
          field: field,
          id: `${uid}-${field.name}`,
          value: values[field.name],
          error: errors[field.name],
          values: values,
          onChange: value => setValue(field.name, value)
        }, field.id))
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-hp",
        "aria-hidden": "true",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("label", {
          htmlFor: `${uid}-hp`,
          children: (0,external_wp_i18n_namespaceObject.__)('Leave this field empty', 'md-codeworks-form-builder')
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("input", {
          id: `${uid}-hp`,
          type: "text",
          tabIndex: -1,
          autoComplete: "off",
          value: honeypot,
          onChange: e => setHoneypot(e.target.value)
        })]
      }), isLast && settings.enableRecaptcha && settings.recaptchaSiteKey && !preview && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Recaptcha, {
        siteKey: settings.recaptchaSiteKey,
        onToken: onToken
      }), status && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: `mdcwfb-alert mdcwfb-alert--${status.type}`,
        role: status.type === 'error' ? 'alert' : 'status',
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
          name: status.type === 'error' ? 'alert' : 'check'
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
          children: status.message
        })]
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-actions",
        children: [index > 0 && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("button", {
          type: "button",
          className: "mdcwfb-button mdcwfb-button--ghost",
          onClick: () => setIndex(i => Math.max(0, i - 1)),
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
            name: "arrowLeft"
          }), (0,external_wp_i18n_namespaceObject.__)('Back', 'md-codeworks-form-builder')]
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("button", {
          type: "submit",
          className: "mdcwfb-button mdcwfb-button--primary",
          disabled: sending,
          "aria-busy": sending || undefined,
          children: [sending && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-spinner",
            "aria-hidden": "true"
          }), isLast && (sending ? (0,external_wp_i18n_namespaceObject.__)('Sending…', 'md-codeworks-form-builder') : settings.submitText || (0,external_wp_i18n_namespaceObject.__)('Submit', 'md-codeworks-form-builder')), !isLast && (0,external_wp_i18n_namespaceObject.__)('Continue', 'md-codeworks-form-builder'), !sending && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Icon, {
            name: isLast ? 'send' : 'arrowRight'
          })]
        })]
      })]
    })]
  });
}
const THEME_VARS = (/* unused pure expression or super */ null && (['accent', 'accent-contrast', 'surface', 'text', 'muted', 'field-bg', 'field-line', 'radius', 'padding']));

/**
 * Button that opens the form in an accessible popup (focus moves in and back, Escape closes).
 *
 * @param {Object}  props      Props.
 * @param {Object}  props.data Data.
 * @param {Element} props.root Mount node (its CSS custom properties are copied to the popup).
 */
function Popup({
  data,
  root
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const dialogRef = useRef(null);
  const headingId = useMemo(() => `mdcwfb-dialog-${++instance}`, []);
  const style = useMemo(() => {
    if (!open || !root) {
      return {};
    }
    const computed = window.getComputedStyle(root);
    const vars = {};
    THEME_VARS.forEach(name => {
      const value = computed.getPropertyValue(`--mdcwfb-${name}`).trim();
      if (value) {
        vars[`--mdcwfb-${name}`] = value;
      }
    });
    return vars;
  }, [open, root]);
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const previous = document.activeElement;
    const trigger = triggerRef.current;
    const {
      overflow
    } = document.body.style;
    document.body.style.overflow = 'hidden';
    window.requestAnimationFrame(() => {
      dialogRef.current?.querySelector('input:not([type=hidden]):not([tabindex="-1"]), select, textarea, button:not(.mdcwfb-modal__close)')?.focus();
    });
    const onKey = event => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const items = Array.from(dialogRef.current.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select, textarea, [tabindex="0"]')).filter(el => el.offsetParent !== null);
        if (!items.length) {
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
      (previous || trigger)?.focus?.();
    };
  }, [open]);
  return /*#__PURE__*/_jsxs(_Fragment, {
    children: [/*#__PURE__*/_jsx("button", {
      type: "button",
      ref: triggerRef,
      className: "mdcwfb-button mdcwfb-button--primary mdcwfb-trigger",
      "aria-haspopup": "dialog",
      onClick: () => setOpen(true),
      children: data.buttonText || __('Open form', 'md-codeworks-form-builder')
    }), open && createPortal(/*#__PURE__*/_jsx("div", {
      className: "mdcwfb-root mdcwfb-overlay",
      role: "presentation",
      style: style,
      onMouseDown: e => e.target === e.currentTarget && setOpen(false),
      children: /*#__PURE__*/_jsxs("div", {
        className: "mdcwfb-card mdcwfb-modal",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": headingId,
        ref: dialogRef,
        children: [/*#__PURE__*/_jsx("button", {
          type: "button",
          className: "mdcwfb-icon-button mdcwfb-modal__close",
          onClick: () => setOpen(false),
          "aria-label": __('Close', 'md-codeworks-form-builder'),
          children: /*#__PURE__*/_jsx(form_Icon, {
            name: "close"
          })
        }), /*#__PURE__*/_jsx(FormView, {
          data: {
            ...data,
            showTitle: true
          },
          headingId: headingId
        })]
      })
    }), document.body)]
  });
}

/**
 * Root component for one [mdcwfb_form] placement.
 *
 * @param {Object}  props      Props.
 * @param {Object}  props.data Data.
 * @param {Element} props.root Mount node.
 */
function App({
  data,
  root
}) {
  if (data.displayMode === 'modal') {
    return /*#__PURE__*/_jsx(Popup, {
      data: data,
      root: root
    });
  }
  return /*#__PURE__*/_jsx("div", {
    className: "mdcwfb-card",
    children: /*#__PURE__*/_jsx(FormView, {
      data: data
    })
  });
}
;// ./src/admin/model.js
/**
 * Builder data helpers: field types, defaults, IDs and names.
 */


/** Field types from PHP (Fields::types()), with a fallback for safety. */
const FIELD_TYPES = window.MDCWFBAdmin?.fieldTypes || {
  text: {
    label: 'Text',
    group: 'basic',
    sub: true
  }
};
const GROUPS = [{
  id: 'basic',
  label: (0,external_wp_i18n_namespaceObject.__)('Basic', 'md-codeworks-form-builder')
}, {
  id: 'choice',
  label: (0,external_wp_i18n_namespaceObject.__)('Choices', 'md-codeworks-form-builder')
}, {
  id: 'datetime',
  label: (0,external_wp_i18n_namespaceObject.__)('Date & time', 'md-codeworks-form-builder')
}, {
  id: 'advanced',
  label: (0,external_wp_i18n_namespaceObject.__)('Advanced', 'md-codeworks-form-builder')
}];
const TYPE_ICONS = {
  text: 'editor-textcolor',
  email: 'email',
  tel: 'phone',
  number: 'editor-ol',
  textarea: 'editor-paragraph',
  select: 'arrow-down-alt2',
  radio: 'marker',
  checkbox: 'yes-alt',
  date: 'calendar',
  time: 'clock',
  calendar: 'calendar-alt',
  file: 'upload',
  repeater: 'controls-repeat'
};
const OPERATORS = [{
  value: 'equals',
  label: (0,external_wp_i18n_namespaceObject.__)('is', 'md-codeworks-form-builder')
}, {
  value: 'not_equals',
  label: (0,external_wp_i18n_namespaceObject.__)('is not', 'md-codeworks-form-builder')
}, {
  value: 'contains',
  label: (0,external_wp_i18n_namespaceObject.__)('contains', 'md-codeworks-form-builder')
}, {
  value: 'not_empty',
  label: (0,external_wp_i18n_namespaceObject.__)('is filled in', 'md-codeworks-form-builder')
}, {
  value: 'empty',
  label: (0,external_wp_i18n_namespaceObject.__)('is empty', 'md-codeworks-form-builder')
}];
const CHOICE_TYPES = ['select', 'radio', 'checkbox'];

/**
 * Random ID.
 *
 * @param {string} prefix Prefix.
 * @return {string} ID.
 */
function uid(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Turns a label into a field name (lowercase letters, digits and underscores).
 *
 * @param {string} value Text.
 * @return {string} Name.
 */
function slugify(value) {
  return String(value || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
}

/**
 * Default label of a new field.
 *
 * @param {string} type Type.
 * @return {string} Label.
 */
function defaultLabel(type) {
  return FIELD_TYPES[type]?.label || (0,external_wp_i18n_namespaceObject.__)('New field', 'md-codeworks-form-builder');
}

/**
 * A new field of a type, with a name that is unique among `taken`.
 *
 * @param {string}   type  Type.
 * @param {string[]} taken Names already used.
 * @return {Object} Field.
 */
function createField(type, taken = []) {
  const label = defaultLabel(type);
  return {
    id: uid('field'),
    label,
    name: uniqueName(slugify(label) || 'field', taken),
    type,
    placeholder: '',
    description: '',
    width: 'full',
    required: false,
    hideLabel: false,
    multiple: type === 'file',
    maxFiles: 5,
    allowedTypes: 'jpg,jpeg,png,pdf,doc,docx',
    minDate: type === 'calendar' ? 'today' : '',
    maxDate: '',
    disableWeekends: false,
    disabledDates: [],
    minTime: type === 'time' ? '09:00' : '',
    maxTime: type === 'time' ? '17:00' : '',
    timeStep: 30,
    options: CHOICE_TYPES.includes(type) ? [(0,external_wp_i18n_namespaceObject.__)('Option 1', 'md-codeworks-form-builder'), (0,external_wp_i18n_namespaceObject.__)('Option 2', 'md-codeworks-form-builder'), (0,external_wp_i18n_namespaceObject.__)('Option 3', 'md-codeworks-form-builder')] : [],
    conditions: [],
    subFields: type === 'repeater' ? [{
      ...createField('text'),
      label: (0,external_wp_i18n_namespaceObject.__)('Item', 'md-codeworks-form-builder'),
      name: 'item'
    }] : []
  };
}

/**
 * Appends _2, _3… until the name is free.
 *
 * @param {string}   base  Wanted name.
 * @param {string[]} taken Names in use.
 * @return {string} Name.
 */
function uniqueName(base, taken) {
  let name = base || 'field';
  let i = 2;
  while (taken.includes(name)) {
    name = `${base}_${i++}`;
  }
  return name;
}

/**
 * All top-level field names of a form.
 *
 * @param {Array} steps Steps.
 * @return {string[]} Names.
 */
function allNames(steps) {
  return (steps || []).flatMap(step => (step.fields || []).map(f => f.name));
}

/**
 * Fields that can drive a condition (no files or repeaters).
 *
 * @param {Array}  steps     Steps.
 * @param {string} excludeId Field to leave out (the one being edited).
 * @return {Object[]} Fields.
 */
function conditionSources(steps, excludeId) {
  return (steps || []).flatMap(step => step.fields || []).filter(f => f.id !== excludeId && !['file', 'repeater'].includes(f.type));
}

/**
 * Moves an item in a list.
 *
 * @param {Array}  list List.
 * @param {number} from From index.
 * @param {number} to   To index.
 * @return {Array} New list.
 */
function move(list, from, to) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
;// ./src/admin/field-editor.jsx
/**
 * Settings panel of one field, shown when its card is open in the builder.
 */






/**
 * Segmented control (two to four options).
 *
 * @param {Object}   props          Props.
 * @param {string}   props.label    Label.
 * @param {string}   props.value    Value.
 * @param {Array}    props.options  {value,label}[].
 * @param {Function} props.onChange Change.
 */

function Segmented({
  label,
  value,
  options,
  onChange
}) {
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-segmented-field",
    children: [label && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
      className: "mdcwfb-control-label",
      children: label
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
      className: "mdcwfb-segmented",
      role: "radiogroup",
      "aria-label": label,
      children: options.map(option => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("button", {
        type: "button",
        role: "radio",
        "aria-checked": value === option.value,
        className: value === option.value ? 'is-active' : '',
        onClick: () => onChange(option.value),
        children: option.label
      }, option.value))
    })]
  });
}

/**
 * Date rule input with quick presets.
 *
 * @param {Object}   props          Props.
 * @param {string}   props.label    Label.
 * @param {string}   props.value    Rule.
 * @param {Function} props.onChange Change.
 */
function DateRule({
  label,
  value,
  onChange
}) {
  const presets = [{
    value: '',
    label: (0,external_wp_i18n_namespaceObject.__)('Any', 'md-codeworks-form-builder')
  }, {
    value: 'today',
    label: (0,external_wp_i18n_namespaceObject.__)('Today', 'md-codeworks-form-builder')
  }, {
    value: '+1',
    label: (0,external_wp_i18n_namespaceObject.__)('Tomorrow', 'md-codeworks-form-builder')
  }, {
    value: '+30',
    label: (0,external_wp_i18n_namespaceObject.__)('In 30 days', 'md-codeworks-form-builder')
  }];
  const resolved = resolveDateRule(value);
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-date-rule",
    children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
      __nextHasNoMarginBottom: true,
      __next40pxDefaultSize: true,
      label: label,
      value: value || '',
      placeholder: (0,external_wp_i18n_namespaceObject.__)('Any date', 'md-codeworks-form-builder'),
      onChange: next => onChange(next.trim()),
      help: resolved ? /* translators: %s: a date. */
      (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('Currently %s', 'md-codeworks-form-builder'), formatDate(resolved)) : (0,external_wp_i18n_namespaceObject.sprintf)(/* translators: %s: an example date such as 2027-03-31. */
      (0,external_wp_i18n_namespaceObject.__)('today, +7 (days from today), or a date like %s', 'md-codeworks-form-builder'), '2027-03-31')
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
      className: "mdcwfb-chips",
      children: presets.map(preset => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("button", {
        type: "button",
        className: `mdcwfb-chip${(value || '') === preset.value ? ' is-active' : ''}`,
        onClick: () => onChange(preset.value),
        children: preset.label
      }, preset.label))
    })]
  });
}

/**
 * Conditional logic rows.
 *
 * @param {Object}   props          Props.
 * @param {Object}   props.field    Field.
 * @param {Array}    props.sources  Fields that can be compared.
 * @param {Function} props.onChange Change (patch).
 */
function Conditions({
  field,
  sources,
  onChange
}) {
  const conditions = field.conditions || [];
  const update = (index, patch) => onChange({
    conditions: conditions.map((c, i) => i === index ? {
      ...c,
      ...patch
    } : c)
  });
  if (!sources.length) {
    return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("p", {
      className: "mdcwfb-muted",
      children: (0,external_wp_i18n_namespaceObject.__)('Add another field first: conditions compare this field with other fields.', 'md-codeworks-form-builder')
    });
  }
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-conditions",
    children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("p", {
      className: "mdcwfb-muted",
      children: conditions.length ? (0,external_wp_i18n_namespaceObject.__)('Show this field only when all of these are true:', 'md-codeworks-form-builder') : (0,external_wp_i18n_namespaceObject.__)('This field is always shown.', 'md-codeworks-form-builder')
    }), conditions.map((condition, index) => {
      const source = sources.find(s => s.name === condition.field);
      const needsValue = !['empty', 'not_empty'].includes(condition.operator);
      return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-condition",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.SelectControl, {
          __nextHasNoMarginBottom: true,
          __next40pxDefaultSize: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Field', 'md-codeworks-form-builder'),
          hideLabelFromVision: true,
          value: condition.field,
          options: [{
            value: '',
            label: (0,external_wp_i18n_namespaceObject.__)('Choose a field', 'md-codeworks-form-builder')
          }, ...sources.map(s => ({
            value: s.name,
            label: s.label || s.name
          }))],
          onChange: value => update(index, {
            field: value
          })
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.SelectControl, {
          __nextHasNoMarginBottom: true,
          __next40pxDefaultSize: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Rule', 'md-codeworks-form-builder'),
          hideLabelFromVision: true,
          value: condition.operator,
          options: OPERATORS,
          onChange: value => update(index, {
            operator: value
          })
        }), needsValue && source && CHOICE_TYPES.includes(source.type) && source.type !== 'checkbox' ? /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.SelectControl, {
          __nextHasNoMarginBottom: true,
          __next40pxDefaultSize: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Value', 'md-codeworks-form-builder'),
          hideLabelFromVision: true,
          value: condition.value,
          options: [{
            value: '',
            label: '—'
          }, ...(source.options || []).map(o => ({
            value: o,
            label: o
          }))],
          onChange: value => update(index, {
            value
          })
        }) : /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
          __nextHasNoMarginBottom: true,
          __next40pxDefaultSize: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Value', 'md-codeworks-form-builder'),
          hideLabelFromVision: true,
          disabled: !needsValue,
          placeholder: needsValue ? (0,external_wp_i18n_namespaceObject.__)('Value', 'md-codeworks-form-builder') : '',
          value: needsValue ? condition.value : '',
          onChange: value => update(index, {
            value
          })
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
          icon: "no-alt",
          label: (0,external_wp_i18n_namespaceObject.__)('Remove condition', 'md-codeworks-form-builder'),
          isDestructive: true,
          onClick: () => onChange({
            conditions: conditions.filter((_, i) => i !== index)
          })
        })]
      }, index);
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
      variant: "secondary",
      icon: "plus-alt2",
      onClick: () => onChange({
        conditions: [...conditions, {
          field: sources[0].name,
          operator: 'equals',
          value: ''
        }]
      }),
      children: (0,external_wp_i18n_namespaceObject.__)('Add condition', 'md-codeworks-form-builder')
    })]
  });
}

/**
 * Sub-fields of a repeater.
 *
 * @param {Object}   props          Props.
 * @param {Object}   props.field    Repeater.
 * @param {Function} props.onChange Change (patch).
 */
function SubFields({
  field,
  onChange
}) {
  const subs = field.subFields || [];
  const [open, setOpen] = (0,external_wp_element_namespaceObject.useState)('');
  const subTypes = Object.entries(FIELD_TYPES).filter(([, t]) => t.sub);
  const update = (id, patch) => onChange({
    subFields: subs.map(s => s.id === id ? {
      ...s,
      ...patch
    } : s)
  });
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-subfields",
    children: [subs.map((sub, index) => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: `mdcwfb-subfield${open === sub.id ? ' is-open' : ''}`,
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-subfield__head",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("button", {
          type: "button",
          className: "mdcwfb-subfield__toggle",
          "aria-expanded": open === sub.id,
          onClick: () => setOpen(open === sub.id ? '' : sub.id),
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: `dashicons dashicons-arrow-${open === sub.id ? 'down' : 'right'}-alt2`,
            "aria-hidden": "true"
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("strong", {
            children: sub.label || sub.name
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-type-chip",
            children: FIELD_TYPES[sub.type]?.label || sub.type
          })]
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
          size: "small",
          icon: "arrow-up-alt2",
          label: (0,external_wp_i18n_namespaceObject.__)('Move up', 'md-codeworks-form-builder'),
          disabled: index === 0,
          onClick: () => onChange({
            subFields: swap(subs, index, index - 1)
          })
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
          size: "small",
          icon: "arrow-down-alt2",
          label: (0,external_wp_i18n_namespaceObject.__)('Move down', 'md-codeworks-form-builder'),
          disabled: index === subs.length - 1,
          onClick: () => onChange({
            subFields: swap(subs, index, index + 1)
          })
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
          size: "small",
          icon: "trash",
          isDestructive: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Delete', 'md-codeworks-form-builder'),
          onClick: () => onChange({
            subFields: subs.filter(s => s.id !== sub.id)
          })
        })]
      }), open === sub.id && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
        className: "mdcwfb-subfield__body",
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(FieldEditor, {
          field: sub,
          isSub: true,
          siblingNames: subs.filter(s => s.id !== sub.id).map(s => s.name),
          sources: subs.filter(s => s.id !== sub.id),
          onChange: patch => update(sub.id, patch)
        })
      })]
    }, sub.id)), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.SelectControl, {
      __nextHasNoMarginBottom: true,
      __next40pxDefaultSize: true,
      label: (0,external_wp_i18n_namespaceObject.__)('Add a sub-field', 'md-codeworks-form-builder'),
      value: "",
      options: [{
        value: '',
        label: (0,external_wp_i18n_namespaceObject.__)('Choose a type…', 'md-codeworks-form-builder')
      }, ...subTypes.map(([value, t]) => ({
        value,
        label: t.label
      }))],
      onChange: type => {
        if (!type) {
          return;
        }
        const sub = createField(type, subs.map(s => s.name));
        onChange({
          subFields: [...subs, sub]
        });
        setOpen(sub.id);
      }
    })]
  });
}
function swap(list, a, b) {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}
const TIME_STEPS = [5, 10, 15, 20, 30, 45, 60, 90, 120];

/**
 * Settings of one field: General, type-specific options, and Logic.
 *
 * @param {Object}   props              Props.
 * @param {Object}   props.field        Field.
 * @param {boolean}  props.isSub        Inside a repeater.
 * @param {string[]} props.siblingNames Names used by other fields.
 * @param {Array}    props.sources      Fields usable in conditions.
 * @param {Function} props.onChange     Change (patch).
 */
function FieldEditor({
  field,
  isSub = false,
  siblingNames = [],
  sources = [],
  onChange
}) {
  const [tab, setTab] = (0,external_wp_element_namespaceObject.useState)('general');
  const type = field.type;
  const types = Object.entries(FIELD_TYPES).filter(([, t]) => !isSub || t.sub);
  const hasPlaceholder = !['radio', 'checkbox', 'calendar', 'file', 'repeater'].includes(type);
  const optionsTab = {
    select: (0,external_wp_i18n_namespaceObject.__)('Options', 'md-codeworks-form-builder'),
    radio: (0,external_wp_i18n_namespaceObject.__)('Options', 'md-codeworks-form-builder'),
    checkbox: (0,external_wp_i18n_namespaceObject.__)('Options', 'md-codeworks-form-builder'),
    date: (0,external_wp_i18n_namespaceObject.__)('Dates', 'md-codeworks-form-builder'),
    calendar: (0,external_wp_i18n_namespaceObject.__)('Dates', 'md-codeworks-form-builder'),
    time: (0,external_wp_i18n_namespaceObject.__)('Times', 'md-codeworks-form-builder'),
    file: (0,external_wp_i18n_namespaceObject.__)('Files', 'md-codeworks-form-builder'),
    repeater: (0,external_wp_i18n_namespaceObject.__)('Sub-fields', 'md-codeworks-form-builder')
  }[type];
  const tabs = [{
    id: 'general',
    label: (0,external_wp_i18n_namespaceObject.__)('General', 'md-codeworks-form-builder')
  }, optionsTab && {
    id: 'options',
    label: optionsTab
  }, {
    id: 'logic',
    label: field.conditions?.length ? (0,external_wp_i18n_namespaceObject.sprintf)('%1$s (%2$d)', (0,external_wp_i18n_namespaceObject.__)('Logic', 'md-codeworks-form-builder'), field.conditions.length) : (0,external_wp_i18n_namespaceObject.__)('Logic', 'md-codeworks-form-builder')
  }].filter(Boolean);
  const activeTab = tabs.some(t => t.id === tab) ? tab : 'general';
  const duplicate = siblingNames.includes(field.name);
  const setLabel = label => {
    // Keep the name in step with the label until the name is edited by hand.
    const auto = !field.name || field.name === slugify(field.label) || field.name.startsWith(slugify(field.label) + '_');
    onChange(auto ? {
      label,
      name: uniqueName(slugify(label) || 'field', siblingNames)
    } : {
      label
    });
  };
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-editor",
    children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
      className: "mdcwfb-tabs mdcwfb-tabs--small",
      role: "tablist",
      children: tabs.map(t => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("button", {
        type: "button",
        role: "tab",
        "aria-selected": activeTab === t.id,
        className: activeTab === t.id ? 'is-active' : '',
        onClick: () => setTab(t.id),
        children: t.label
      }, t.id))
    }), activeTab === 'general' && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-form-grid",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Label', 'md-codeworks-form-builder'),
        value: field.label,
        onChange: setLabel
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.SelectControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Type', 'md-codeworks-form-builder'),
        value: type,
        options: types.map(([value, t]) => ({
          value,
          label: t.label
        })),
        onChange: next => {
          const fresh = createField(next);
          onChange({
            type: next,
            options: CHOICE_TYPES.includes(next) && !field.options?.length ? fresh.options : field.options,
            subFields: next === 'repeater' && !field.subFields?.length ? fresh.subFields : field.subFields,
            multiple: next === 'file' ? true : field.multiple,
            minTime: next === 'time' && !field.minTime ? fresh.minTime : field.minTime,
            maxTime: next === 'time' && !field.maxTime ? fresh.maxTime : field.maxTime
          });
        }
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Field name', 'md-codeworks-form-builder'),
        value: field.name,
        onChange: name => onChange({
          name: slugify(name)
        }),
        help: duplicate ? (0,external_wp_i18n_namespaceObject.__)('Another field already uses this name. It will get a number added when you save.', 'md-codeworks-form-builder') : (0,external_wp_i18n_namespaceObject.__)('Used in entries and conditions.', 'md-codeworks-form-builder'),
        className: duplicate ? 'has-warning' : ''
      }), hasPlaceholder ? /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Placeholder', 'md-codeworks-form-builder'),
        value: field.placeholder,
        onChange: placeholder => onChange({
          placeholder
        })
      }) : /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {}), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
        className: "mdcwfb-span-2",
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
          __nextHasNoMarginBottom: true,
          __next40pxDefaultSize: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Help text', 'md-codeworks-form-builder'),
          value: field.description,
          onChange: description => onChange({
            description
          }),
          placeholder: (0,external_wp_i18n_namespaceObject.__)('Shown under the label', 'md-codeworks-form-builder')
        })
      }), !['calendar', 'repeater'].includes(type) && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Segmented, {
        label: (0,external_wp_i18n_namespaceObject.__)('Width', 'md-codeworks-form-builder'),
        value: field.width === 'half' ? 'half' : 'full',
        options: [{
          value: 'full',
          label: (0,external_wp_i18n_namespaceObject.__)('Full', 'md-codeworks-form-builder')
        }, {
          value: 'half',
          label: (0,external_wp_i18n_namespaceObject.__)('Half', 'md-codeworks-form-builder')
        }],
        onChange: width => onChange({
          width
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-toggles",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.ToggleControl, {
          __nextHasNoMarginBottom: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Required', 'md-codeworks-form-builder'),
          checked: !!field.required,
          onChange: required => onChange({
            required
          })
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.ToggleControl, {
          __nextHasNoMarginBottom: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Hide label', 'md-codeworks-form-builder'),
          checked: !!field.hideLabel,
          onChange: hideLabel => onChange({
            hideLabel
          })
        })]
      })]
    }), activeTab === 'options' && CHOICE_TYPES.includes(type) && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextareaControl, {
      __nextHasNoMarginBottom: true,
      label: (0,external_wp_i18n_namespaceObject.__)('Options', 'md-codeworks-form-builder'),
      help: (0,external_wp_i18n_namespaceObject.__)('One option per line.', 'md-codeworks-form-builder'),
      rows: 6,
      value: (field.options || []).join('\n'),
      onChange: text => onChange({
        options: text.split('\n')
      }),
      onBlur: () => onChange({
        options: (field.options || []).map(o => o.trim()).filter(Boolean)
      })
    }), activeTab === 'options' && (type === 'date' || type === 'calendar') && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-form-grid",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(DateRule, {
        label: (0,external_wp_i18n_namespaceObject.__)('Earliest date', 'md-codeworks-form-builder'),
        value: field.minDate,
        onChange: minDate => onChange({
          minDate
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(DateRule, {
        label: (0,external_wp_i18n_namespaceObject.__)('Latest date', 'md-codeworks-form-builder'),
        value: field.maxDate,
        onChange: maxDate => onChange({
          maxDate
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
        className: "mdcwfb-span-2",
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.ToggleControl, {
          __nextHasNoMarginBottom: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Block weekends (Saturday and Sunday)', 'md-codeworks-form-builder'),
          checked: !!field.disableWeekends,
          onChange: disableWeekends => onChange({
            disableWeekends
          })
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
        className: "mdcwfb-span-2",
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextareaControl, {
          __nextHasNoMarginBottom: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Blocked dates', 'md-codeworks-form-builder'),
          help: (0,external_wp_i18n_namespaceObject.__)('One date per line, as YYYY-MM-DD (for example holidays or fully booked days).', 'md-codeworks-form-builder'),
          rows: 3,
          value: (field.disabledDates || []).join('\n'),
          onChange: text => onChange({
            disabledDates: text.split(/[\n,]/).map(d => d.trim()).filter((d, i, list) => d || i === list.length - 1)
          }),
          onBlur: () => onChange({
            disabledDates: (field.disabledDates || []).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d))
          })
        })
      }), type === 'date' && field.disableWeekends && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("p", {
        className: "mdcwfb-muted mdcwfb-span-2",
        children: (0,external_wp_i18n_namespaceObject.__)("Tip: browsers' date pickers cannot grey out weekends. Visitors get a message instead. Use the Calendar field to show blocked days.", 'md-codeworks-form-builder')
      })]
    }), activeTab === 'options' && type === 'time' && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-form-grid",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        type: "time",
        label: (0,external_wp_i18n_namespaceObject.__)('Earliest time', 'md-codeworks-form-builder'),
        value: field.minTime,
        onChange: minTime => onChange({
          minTime
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        type: "time",
        label: (0,external_wp_i18n_namespaceObject.__)('Latest time', 'md-codeworks-form-builder'),
        value: field.maxTime,
        onChange: maxTime => onChange({
          maxTime
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.SelectControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Interval', 'md-codeworks-form-builder'),
        value: String(field.timeStep || 30),
        options: [{
          value: '1',
          label: (0,external_wp_i18n_namespaceObject.__)('Free entry (any minute)', 'md-codeworks-form-builder')
        }, /* translators: %d: number of minutes. */
        ...TIME_STEPS.map(m => ({
          value: String(m),
          label: (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('Every %d minutes', 'md-codeworks-form-builder'), m)
        }))],
        onChange: value => onChange({
          timeStep: Number(value)
        }),
        help: Number(field.timeStep) >= 5 ? (0,external_wp_i18n_namespaceObject.__)('Visitors pick from a list of time slots.', 'md-codeworks-form-builder') : (0,external_wp_i18n_namespaceObject.__)("Visitors type a time or use the browser's picker.", 'md-codeworks-form-builder')
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-time-preview",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
          className: "mdcwfb-control-label",
          children: (0,external_wp_i18n_namespaceObject.__)('Available', 'md-codeworks-form-builder')
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("span", {
          children: [formatTime(field.minTime || '00:00'), " \u2013", ' ', formatTime(field.maxTime || '23:59')]
        })]
      })]
    }), activeTab === 'options' && type === 'file' && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-form-grid",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
        className: "mdcwfb-span-2",
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.ToggleControl, {
          __nextHasNoMarginBottom: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Allow several files', 'md-codeworks-form-builder'),
          checked: !!field.multiple,
          onChange: multiple => onChange({
            multiple
          })
        })
      }), field.multiple && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        type: "number",
        min: 1,
        max: 20,
        label: (0,external_wp_i18n_namespaceObject.__)('Maximum files', 'md-codeworks-form-builder'),
        value: field.maxFiles,
        onChange: value => onChange({
          maxFiles: Math.min(20, Math.max(1, parseInt(value, 10) || 1))
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Allowed file types', 'md-codeworks-form-builder'),
        value: field.allowedTypes,
        onChange: allowedTypes => onChange({
          allowedTypes
        }),
        help: (0,external_wp_i18n_namespaceObject.__)('Extensions separated by commas. Only types WordPress allows are kept.', 'md-codeworks-form-builder')
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("p", {
        className: "mdcwfb-muted mdcwfb-span-2",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
          className: "dashicons dashicons-lock",
          "aria-hidden": "true"
        }), ' ', (0,external_wp_i18n_namespaceObject.__)('Files are stored privately and can only be downloaded by administrators from the entry screen.', 'md-codeworks-form-builder')]
      })]
    }), activeTab === 'options' && type === 'repeater' && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(SubFields, {
      field: field,
      onChange: onChange
    }), activeTab === 'logic' && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Conditions, {
      field: field,
      sources: sources,
      onChange: onChange
    })]
  });
}
;// ./src/admin/index.jsx
/**
 * Form builder (MD Forms › Edit Form). Edits the form configuration and keeps it in a hidden input,
 * which WordPress saves with the post (CPT::save() sanitizes it).
 *
 * Tabs: Build (steps and fields), Settings (email, messages, spam protection), Preview.
 */








/**
 * One field in the canvas: a summary row that opens its settings.
 *
 * @param {Object} props              Props.
 * @param          props.field
 * @param          props.index
 * @param          props.count
 * @param          props.open
 * @param          props.steps
 * @param          props.dragState
 * @param          props.onToggle
 * @param          props.onChange
 * @param          props.onMove
 * @param          props.onDuplicate
 * @param          props.onDelete
 * @param          props.dragHandlers
 */

function FieldCard({
  field,
  index,
  count,
  open,
  steps,
  dragState,
  onToggle,
  onChange,
  onMove,
  onDuplicate,
  onDelete,
  dragHandlers
}) {
  const names = allNames(steps).filter((n, i, list) => n !== field.name || list.indexOf(n) !== i);
  const [canDrag, setCanDrag] = (0,external_wp_element_namespaceObject.useState)(false);
  const classes = ['mdcwfb-field-card', open && 'is-open', dragState.dragging === field.id && 'is-dragging', dragState.over === field.id && 'is-drop-target'].filter(Boolean).join(' ');
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: classes,
    draggable: canDrag,
    ...dragHandlers,
    onDragEnd: e => {
      setCanDrag(false);
      dragHandlers.onDragEnd(e);
    },
    children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-field-card__head",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
        className: "mdcwfb-drag",
        title: (0,external_wp_i18n_namespaceObject.__)('Drag to reorder', 'md-codeworks-form-builder'),
        "aria-hidden": "true",
        onMouseDown: () => setCanDrag(true),
        onMouseUp: () => setCanDrag(false),
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
          className: "dashicons dashicons-move"
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
        className: "mdcwfb-type-icon",
        "aria-hidden": "true",
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
          className: `dashicons dashicons-${TYPE_ICONS[field.type] || 'admin-generic'}`
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("button", {
        type: "button",
        className: "mdcwfb-field-card__summary",
        "aria-expanded": open,
        onClick: onToggle,
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("span", {
          className: "mdcwfb-field-card__label",
          children: [field.label || (0,external_wp_i18n_namespaceObject.__)('(no label)', 'md-codeworks-form-builder'), field.required && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-required",
            title: (0,external_wp_i18n_namespaceObject.__)('Required', 'md-codeworks-form-builder'),
            children: "*"
          })]
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("span", {
          className: "mdcwfb-field-card__meta",
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-type-chip",
            children: FIELD_TYPES[field.type]?.label || field.type
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("code", {
            children: field.name
          }), field.width === 'half' && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-badge",
            children: (0,external_wp_i18n_namespaceObject.__)('Half width', 'md-codeworks-form-builder')
          }), field.conditions?.length > 0 && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("span", {
            className: "mdcwfb-badge mdcwfb-badge--logic",
            children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
              className: "dashicons dashicons-randomize",
              "aria-hidden": "true"
            }), (0,external_wp_i18n_namespaceObject.__)('Conditional', 'md-codeworks-form-builder')]
          })]
        })]
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-field-card__actions",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
          size: "small",
          icon: "arrow-up-alt2",
          label: (0,external_wp_i18n_namespaceObject.__)('Move up', 'md-codeworks-form-builder'),
          disabled: index === 0,
          onClick: () => onMove(-1)
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
          size: "small",
          icon: "arrow-down-alt2",
          label: (0,external_wp_i18n_namespaceObject.__)('Move down', 'md-codeworks-form-builder'),
          disabled: index === count - 1,
          onClick: () => onMove(1)
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
          size: "small",
          icon: "admin-page",
          label: (0,external_wp_i18n_namespaceObject.__)('Duplicate', 'md-codeworks-form-builder'),
          onClick: onDuplicate
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
          size: "small",
          icon: "trash",
          isDestructive: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Delete', 'md-codeworks-form-builder'),
          onClick: onDelete
        })]
      })]
    }), open && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
      className: "mdcwfb-field-card__body",
      children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(FieldEditor, {
        field: field,
        siblingNames: names,
        sources: conditionSources(steps, field.id),
        onChange: onChange
      })
    })]
  });
}

/**
 * Build tab.
 *
 * @param {Object} props           Props.
 * @param          props.config
 * @param          props.setConfig
 */
function BuildTab({
  config,
  setConfig
}) {
  const steps = config.steps;
  const [stepId, setStepId] = (0,external_wp_element_namespaceObject.useState)(steps[0]?.id);
  const [openId, setOpenId] = (0,external_wp_element_namespaceObject.useState)('');
  const [drag, setDrag] = (0,external_wp_element_namespaceObject.useState)({
    dragging: '',
    over: ''
  });
  const step = steps.find(s => s.id === stepId) || steps[0];
  const stepIndex = steps.indexOf(step);
  const setSteps = next => setConfig(prev => ({
    ...prev,
    steps: typeof next === 'function' ? next(prev.steps) : next
  }));
  const updateStep = patch => setSteps(list => list.map(s => s.id === step.id ? {
    ...s,
    ...patch
  } : s));
  const setFields = fn => setSteps(list => list.map(s => s.id === step.id ? {
    ...s,
    fields: fn(s.fields)
  } : s));
  const addField = type => {
    const field = createField(type, allNames(steps));
    const openIndex = step.fields.findIndex(f => f.id === openId);
    setFields(fields => {
      const next = [...fields];
      next.splice(openIndex >= 0 ? openIndex + 1 : next.length, 0, field);
      return next;
    });
    setOpenId(field.id);
    window.requestAnimationFrame(() => document.querySelector('.mdcwfb-field-card.is-open')?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest'
    }));
  };
  const addStep = () => {
    /* translators: %d: step number. */
    const next = {
      id: uid('step'),
      title: (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('Step %d', 'md-codeworks-form-builder'), steps.length + 1),
      fields: []
    };
    setSteps([...steps, next]);
    setStepId(next.id);
  };
  const deleteStep = () => {
    if (steps.length <= 1) {
      return;
    }
    if (step.fields.length && !window.confirm((0,external_wp_i18n_namespaceObject.__)('Delete this step and its fields?', 'md-codeworks-form-builder'))) {
      return;
    }
    const next = steps.filter(s => s.id !== step.id);
    setSteps(next);
    setStepId(next[Math.max(0, stepIndex - 1)].id);
  };
  const dragHandlers = field => ({
    // Cards are draggable only while the handle is held, so text in their inputs stays selectable.
    onDragStart: e => {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', field.id);
      setDrag({
        dragging: field.id,
        over: ''
      });
    },
    onDragOver: e => {
      e.preventDefault();
      if (drag.over !== field.id && drag.dragging && drag.dragging !== field.id) {
        setDrag(d => ({
          ...d,
          over: field.id
        }));
      }
    },
    onDrop: e => {
      e.preventDefault();
      const from = step.fields.findIndex(f => f.id === e.dataTransfer.getData('text/plain'));
      const to = step.fields.findIndex(f => f.id === field.id);
      if (from >= 0 && to >= 0 && from !== to) {
        setFields(fields => move(fields, from, to));
      }
      setDrag({
        dragging: '',
        over: ''
      });
    },
    onDragEnd: () => setDrag({
      dragging: '',
      over: ''
    })
  });
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-build",
    children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("aside", {
      className: "mdcwfb-palette",
      "aria-label": (0,external_wp_i18n_namespaceObject.__)('Add a field', 'md-codeworks-form-builder'),
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("h3", {
        className: "mdcwfb-panel-title",
        children: (0,external_wp_i18n_namespaceObject.__)('Add a field', 'md-codeworks-form-builder')
      }), GROUPS.map(group => {
        const types = Object.entries(FIELD_TYPES).filter(([, t]) => t.group === group.id);
        return types.length ? /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
          className: "mdcwfb-palette__group",
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-palette__group-label",
            children: group.label
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
            className: "mdcwfb-palette__items",
            children: types.map(([type, t]) => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("button", {
              type: "button",
              className: "mdcwfb-palette__item",
              onClick: () => addField(type),
              children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
                className: `dashicons dashicons-${TYPE_ICONS[type] || 'admin-generic'}`,
                "aria-hidden": "true"
              }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
                children: t.label
              })]
            }, type))
          })]
        }, group.id) : null;
      })]
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("section", {
      className: "mdcwfb-canvas",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-step-tabs",
        role: "tablist",
        "aria-label": (0,external_wp_i18n_namespaceObject.__)('Steps', 'md-codeworks-form-builder'),
        children: [steps.map((s, i) => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("button", {
          type: "button",
          role: "tab",
          "aria-selected": s.id === step.id,
          className: `mdcwfb-step-tab${s.id === step.id ? ' is-active' : ''}`,
          onClick: () => setStepId(s.id),
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-step-tab__num",
            children: i + 1
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-step-tab__title",
            children: s.title || (0,external_wp_i18n_namespaceObject.__)('Untitled step', 'md-codeworks-form-builder')
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-step-tab__count",
            children: s.fields.length
          })]
        }, s.id)), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
          variant: "tertiary",
          icon: "plus-alt2",
          onClick: addStep,
          children: (0,external_wp_i18n_namespaceObject.__)('Add step', 'md-codeworks-form-builder')
        })]
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-step-head",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
          __nextHasNoMarginBottom: true,
          __next40pxDefaultSize: true,
          className: "mdcwfb-step-title",
          label: (0,external_wp_i18n_namespaceObject.__)('Step title', 'md-codeworks-form-builder'),
          value: step.title,
          onChange: title => updateStep({
            title
          }),
          help: steps.length === 1 ? (0,external_wp_i18n_namespaceObject.__)('Add a second step to turn this into a multi-step form.', 'md-codeworks-form-builder') : undefined
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
          className: "mdcwfb-step-head__actions",
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
            size: "small",
            icon: "arrow-left-alt2",
            label: (0,external_wp_i18n_namespaceObject.__)('Move step left', 'md-codeworks-form-builder'),
            disabled: stepIndex === 0,
            onClick: () => setSteps(move(steps, stepIndex, stepIndex - 1))
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
            size: "small",
            icon: "arrow-right-alt2",
            label: (0,external_wp_i18n_namespaceObject.__)('Move step right', 'md-codeworks-form-builder'),
            disabled: stepIndex === steps.length - 1,
            onClick: () => setSteps(move(steps, stepIndex, stepIndex + 1))
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Button, {
            size: "small",
            icon: "trash",
            isDestructive: true,
            label: (0,external_wp_i18n_namespaceObject.__)('Delete step', 'md-codeworks-form-builder'),
            disabled: steps.length <= 1,
            onClick: deleteStep
          })]
        })]
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-field-list",
        children: [step.fields.map((field, index) => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(FieldCard, {
          field: field,
          index: index,
          count: step.fields.length,
          open: openId === field.id,
          steps: steps,
          dragState: drag,
          dragHandlers: dragHandlers(field),
          onToggle: () => setOpenId(openId === field.id ? '' : field.id),
          onChange: patch => setFields(fields => fields.map(f => f.id === field.id ? {
            ...f,
            ...patch
          } : f)),
          onMove: delta => setFields(fields => move(fields, index, index + delta)),
          onDuplicate: () => {
            const copy = {
              ...JSON.parse(JSON.stringify(field)),
              id: uid('field')
            };
            copy.name = uniqueName(`${field.name}_copy`, allNames(steps));
            /* translators: %s: field label. */
            copy.label = (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject.__)('%s (copy)', 'md-codeworks-form-builder'), field.label);
            setFields(fields => {
              const next = [...fields];
              next.splice(index + 1, 0, copy);
              return next;
            });
            setOpenId(copy.id);
          },
          onDelete: () => {
            setFields(fields => fields.filter(f => f.id !== field.id));
            if (openId === field.id) {
              setOpenId('');
            }
          }
        }, field.id)), !step.fields.length && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
          className: "mdcwfb-empty",
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "dashicons dashicons-welcome-add-page",
            "aria-hidden": "true"
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("strong", {
            children: (0,external_wp_i18n_namespaceObject.__)('This step has no fields yet', 'md-codeworks-form-builder')
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            children: (0,external_wp_i18n_namespaceObject.__)('Pick a field type on the left to add it here.', 'md-codeworks-form-builder')
          })]
        })]
      })]
    })]
  });
}

/**
 * Settings tab.
 *
 * @param {Object} props           Props.
 * @param          props.config
 * @param          props.setConfig
 */
function SettingsTab({
  config,
  setConfig
}) {
  const s = config.settings;
  const set = key => value => setConfig(prev => ({
    ...prev,
    settings: {
      ...prev.settings,
      [key]: value
    }
  }));
  const {
    recaptchaReady = false,
    settingsUrl = ''
  } = window.MDCWFBAdmin || {};
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-settings-grid",
    children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("section", {
      className: "mdcwfb-panel",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("header", {
        className: "mdcwfb-panel__head",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
          className: "dashicons dashicons-email-alt",
          "aria-hidden": "true"
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("h3", {
            children: (0,external_wp_i18n_namespaceObject.__)('Email notification', 'md-codeworks-form-builder')
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("p", {
            children: (0,external_wp_i18n_namespaceObject.__)('Every entry is saved under Entries. You can also get it by email.', 'md-codeworks-form-builder')
          })]
        })]
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.ToggleControl, {
        __nextHasNoMarginBottom: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Send an email for each entry', 'md-codeworks-form-builder'),
        checked: !!s.sendEmail,
        onChange: set('sendEmail')
      }), s.sendEmail && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)(external_ReactJSXRuntime_namespaceObject.Fragment, {
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
          __nextHasNoMarginBottom: true,
          __next40pxDefaultSize: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Send to', 'md-codeworks-form-builder'),
          value: s.emailTo,
          onChange: set('emailTo'),
          help: (0,external_wp_i18n_namespaceObject.__)('Separate several addresses with commas.', 'md-codeworks-form-builder')
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
          __nextHasNoMarginBottom: true,
          __next40pxDefaultSize: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Subject', 'md-codeworks-form-builder'),
          value: s.emailSubject,
          onChange: set('emailSubject')
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.ToggleControl, {
          __nextHasNoMarginBottom: true,
          label: (0,external_wp_i18n_namespaceObject.__)('Attach uploaded files', 'md-codeworks-form-builder'),
          checked: !!s.attachUploads,
          onChange: set('attachUploads')
        })]
      })]
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("section", {
      className: "mdcwfb-panel",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("header", {
        className: "mdcwfb-panel__head",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
          className: "dashicons dashicons-format-chat",
          "aria-hidden": "true"
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("h3", {
            children: (0,external_wp_i18n_namespaceObject.__)('Messages', 'md-codeworks-form-builder')
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("p", {
            children: (0,external_wp_i18n_namespaceObject.__)('What visitors see on the button and after they send the form.', 'md-codeworks-form-builder')
          })]
        })]
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Submit button text', 'md-codeworks-form-builder'),
        value: s.submitText,
        placeholder: (0,external_wp_i18n_namespaceObject.__)('Submit', 'md-codeworks-form-builder'),
        onChange: set('submitText')
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextareaControl, {
        __nextHasNoMarginBottom: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Success message', 'md-codeworks-form-builder'),
        rows: 3,
        value: s.successMessage,
        onChange: set('successMessage')
      })]
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("section", {
      className: "mdcwfb-panel",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("header", {
        className: "mdcwfb-panel__head",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
          className: "dashicons dashicons-shield",
          "aria-hidden": "true"
        }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("h3", {
            children: (0,external_wp_i18n_namespaceObject.__)('Spam protection', 'md-codeworks-form-builder')
          }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("p", {
            children: (0,external_wp_i18n_namespaceObject.__)('A hidden honeypot field is always on. Turn on Google reCAPTCHA v2 ("I\'m not a robot") for more protection.', 'md-codeworks-form-builder')
          })]
        })]
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.ToggleControl, {
        __nextHasNoMarginBottom: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Use Google reCAPTCHA v2', 'md-codeworks-form-builder'),
        checked: !!s.enableRecaptcha,
        onChange: set('enableRecaptcha')
      }), s.enableRecaptcha && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)(external_wp_components_namespaceObject.Notice, {
        status: recaptchaReady ? 'info' : 'warning',
        isDismissible: false,
        children: [recaptchaReady ? (0,external_wp_i18n_namespaceObject.__)('This form uses the reCAPTCHA keys saved in MD Forms › Settings.', 'md-codeworks-form-builder') : (0,external_wp_i18n_namespaceObject.__)('Add your reCAPTCHA v2 site key and secret key in MD Forms › Settings. Until then, reCAPTCHA stays off.', 'md-codeworks-form-builder'), ' ', /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("a", {
          href: settingsUrl,
          children: (0,external_wp_i18n_namespaceObject.__)('Open settings', 'md-codeworks-form-builder')
        })]
      })]
    })]
  });
}

/**
 * Preview tab: the real public form, without sending.
 *
 * @param {Object} props        Props.
 * @param          props.config
 */
function PreviewTab({
  config
}) {
  const [device, setDevice] = (0,external_wp_element_namespaceObject.useState)('desktop');
  const title = document.getElementById('title')?.value || (0,external_wp_i18n_namespaceObject.__)('Form preview', 'md-codeworks-form-builder');
  const data = (0,external_wp_element_namespaceObject.useMemo)(() => ({
    formId: 0,
    displayMode: 'inline',
    title,
    showTitle: true,
    formConfig: config
  }), [config, title]);
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-preview",
    children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-preview__bar",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Segmented, {
        value: device,
        options: [{
          value: 'desktop',
          label: (0,external_wp_i18n_namespaceObject.__)('Desktop', 'md-codeworks-form-builder')
        }, {
          value: 'mobile',
          label: (0,external_wp_i18n_namespaceObject.__)('Mobile', 'md-codeworks-form-builder')
        }],
        onChange: setDevice
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
        className: "mdcwfb-muted",
        children: (0,external_wp_i18n_namespaceObject.__)('Try the form here. Nothing is sent.', 'md-codeworks-form-builder')
      })]
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
      className: `mdcwfb-preview__stage is-${device}`,
      children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
        className: "mdcwfb-root",
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
          className: "mdcwfb-card",
          children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(FormView, {
            data: data,
            preview: true
          }, JSON.stringify(config))
        })
      })
    })]
  });
}

/**
 * Builder app.
 *
 * @param {Object} props         Props.
 * @param {Object} props.initial Saved configuration.
 */
function admin_App({
  initial
}) {
  const [config, setConfig] = (0,external_wp_element_namespaceObject.useState)(initial);
  const [tab, setTab] = (0,external_wp_element_namespaceObject.useState)('build');
  const [dirty, setDirty] = (0,external_wp_element_namespaceObject.useState)(false);
  const first = (0,external_wp_element_namespaceObject.useRef)(true);
  (0,external_wp_element_namespaceObject.useEffect)(() => {
    const input = document.getElementById('mdcwfb-config-input');
    if (input) {
      input.value = JSON.stringify(config);
    }
    if (first.current) {
      first.current = false;
      return;
    }
    setDirty(true);
  }, [config]);

  // Warn before leaving with unsaved changes (not when the post form itself is submitted).
  (0,external_wp_element_namespaceObject.useEffect)(() => {
    const form = document.getElementById('post');
    let submitting = false;
    const onSubmit = () => {
      submitting = true;
    };
    const onLeave = event => {
      if (dirty && !submitting) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    form?.addEventListener('submit', onSubmit);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      form?.removeEventListener('submit', onSubmit);
      window.removeEventListener('beforeunload', onLeave);
    };
  }, [dirty]);
  const fieldCount = config.steps.reduce((n, s) => n + s.fields.length, 0);
  const tabs = [{
    id: 'build',
    label: (0,external_wp_i18n_namespaceObject.__)('Build', 'md-codeworks-form-builder'),
    icon: 'layout'
  }, {
    id: 'settings',
    label: (0,external_wp_i18n_namespaceObject.__)('Settings', 'md-codeworks-form-builder'),
    icon: 'admin-generic'
  }, {
    id: 'preview',
    label: (0,external_wp_i18n_namespaceObject.__)('Preview', 'md-codeworks-form-builder'),
    icon: 'visibility'
  }];
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    className: "mdcwfb-builder",
    children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("header", {
      className: "mdcwfb-builder__bar",
      children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
        className: "mdcwfb-tabs",
        role: "tablist",
        children: tabs.map(t => /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("button", {
          type: "button",
          role: "tab",
          "aria-selected": tab === t.id,
          className: tab === t.id ? 'is-active' : '',
          onClick: () => setTab(t.id),
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: `dashicons dashicons-${t.icon}`,
            "aria-hidden": "true"
          }), t.label]
        }, t.id))
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
        className: "mdcwfb-builder__status",
        children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("span", {
          children: [(0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject._n)('%d field', '%d fields', fieldCount, 'md-codeworks-form-builder'), fieldCount), ' · ', (0,external_wp_i18n_namespaceObject.sprintf)((0,external_wp_i18n_namespaceObject._n)('%d step', '%d steps', config.steps.length, 'md-codeworks-form-builder'), config.steps.length)]
        }), dirty && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("span", {
          className: "mdcwfb-unsaved",
          children: [/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("span", {
            className: "mdcwfb-unsaved__dot",
            "aria-hidden": "true"
          }), (0,external_wp_i18n_namespaceObject.__)('Unsaved changes: click Publish or Update to save', 'md-codeworks-form-builder')]
        })]
      })]
    }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      className: "mdcwfb-builder__body",
      children: [tab === 'build' && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(BuildTab, {
        config: config,
        setConfig: setConfig
      }), tab === 'settings' && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(SettingsTab, {
        config: config,
        setConfig: setConfig
      }), tab === 'preview' && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(PreviewTab, {
        config: config
      })]
    })]
  });
}

/**
 * Fills in keys missing from older configurations.
 *
 * @param {Object} raw Saved configuration.
 * @return {Object} Configuration.
 */
function normalize(raw) {
  const config = raw && typeof raw === 'object' ? raw : {};
  const fill = field => ({
    ...createField(field.type || 'text'),
    ...field,
    subFields: (field.subFields || []).map(fill)
  });
  return {
    settings: {
      sendEmail: true,
      ...(config.settings || {})
    },
    steps: (config.steps?.length ? config.steps : [{
      id: 'step_1',
      title: (0,external_wp_i18n_namespaceObject.__)('Step 1', 'md-codeworks-form-builder'),
      fields: []
    }]).map(step => ({
      ...step,
      fields: (step.fields || []).map(fill)
    }))
  };
}
const mountNode = document.getElementById('mdcwfb-admin-root');
if (mountNode) {
  let initial = {};
  try {
    initial = JSON.parse(mountNode.dataset.config || '{}');
  } catch {}
  ;(0,external_wp_element_namespaceObject.createRoot)(mountNode).render(/*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(admin_App, {
    initial: normalize(initial)
  }));
}

/***/ }

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/******/ 	// expose the modules object (__webpack_modules__)
/******/ 	__webpack_require__.m = __webpack_modules__;
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/chunk loaded */
/******/ 	(() => {
/******/ 		var deferred = [];
/******/ 		__webpack_require__.O = (result, chunkIds, fn) => {
/******/ 			if(chunkIds) {
/******/ 				deferred.push([chunkIds, fn]);
/******/ 				return;
/******/ 			}
/******/ 			for (var i = 0; i < deferred.length; i++) {
/******/ 				let [chunkIds, fn] = deferred[i];
/******/ 				var fulfilled = true;
/******/ 				for (var j = 0; j < chunkIds.length; j++) {
/******/ 					if (__webpack_require__.O.j(chunkIds[j])) {
/******/ 						chunkIds.splice(j--, 1);
/******/ 					} else {
/******/ 						fulfilled = false;
/******/ 					}
/******/ 				}
/******/ 				if(fulfilled) {
/******/ 					deferred.splice(i--, 1)
/******/ 					var r = fn();
/******/ 					if (r !== undefined) result = r;
/******/ 				}
/******/ 			}
/******/ 			return result;
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	__webpack_require__.o = (obj, prop) => (Object.hasOwn(obj, prop));
/******/ 	
/******/ 	/* webpack/runtime/jsonp chunk loading */
/******/ 	(() => {
/******/ 		// no baseURI
/******/ 		
/******/ 		// object to store loaded and loading chunks
/******/ 		// undefined = chunk not loaded, null = chunk preloaded/prefetched
/******/ 		// [resolve, reject, Promise] = chunk loading, 0 = chunk loaded
/******/ 		var installedChunks = {
/******/ 			773: 0,
/******/ 			641: 0
/******/ 		};
/******/ 		
/******/ 		// no chunk on demand loading
/******/ 		
/******/ 		// no prefetching
/******/ 		
/******/ 		// no preloaded
/******/ 		
/******/ 		// no HMR
/******/ 		
/******/ 		// no HMR manifest
/******/ 		
/******/ 		__webpack_require__.O.j = (chunkId) => (installedChunks[chunkId] === 0);
/******/ 		
/******/ 		// install a JSONP callback for chunk loading
/******/ 		var webpackJsonpCallback = (parentChunkLoadingFunction, data) => {
/******/ 			let [chunkIds, moreModules, runtime] = data;
/******/ 			// add "moreModules" to the modules object,
/******/ 			// then flag all "chunkIds" as loaded and fire callback
/******/ 			var moduleId, chunkId;
/******/ 			if(chunkIds.some((id) => (installedChunks[id] !== 0))) {
/******/ 				Object.assign(__webpack_require__.m, moreModules);
/******/ 				if(runtime) var result = runtime(__webpack_require__);
/******/ 			}
/******/ 			if(parentChunkLoadingFunction) parentChunkLoadingFunction(data);
/******/ 			for(chunkId of chunkIds) {
/******/ 				if(__webpack_require__.o(installedChunks, chunkId) && installedChunks[chunkId]) {
/******/ 					installedChunks[chunkId][0]();
/******/ 				}
/******/ 				installedChunks[chunkId] = 0;
/******/ 			}
/******/ 			return __webpack_require__.O(result);
/******/ 		}
/******/ 		
/******/ 		var chunkLoadingGlobal = globalThis["webpackChunkmd_codeworks_form_builder"];
/******/ 		if(!Array.isArray(chunkLoadingGlobal)) chunkLoadingGlobal = globalThis["webpackChunkmd_codeworks_form_builder"] = [];
/******/ 		chunkLoadingGlobal.forEach(webpackJsonpCallback.bind(0, 0));
/******/ 		chunkLoadingGlobal.push = webpackJsonpCallback.bind(0, chunkLoadingGlobal.push.bind(chunkLoadingGlobal));
/******/ 	})();
/******/ 	
/************************************************************************/
/******/ 	
/******/ 	// startup
/******/ 	// Load entry module and return exports
/******/ 	// This entry module depends on other loaded chunks and execution need to be delayed
/******/ 	let __webpack_exports__ = __webpack_require__.O(undefined, [641], () => (__webpack_require__(223)))
/******/ 	__webpack_exports__ = __webpack_require__.O(__webpack_exports__);
/******/ 	
/******/ })()
;