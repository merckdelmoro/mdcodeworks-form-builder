/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	// The require scope
/******/ 	var __webpack_require__ = {};
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/compat get default export */
/******/ 	// getDefaultExport function for compatibility with non-harmony modules
/******/ 	__webpack_require__.n = (module) => {
/******/ 		var getter = module && module.__esModule ?
/******/ 			() => (module['default']) :
/******/ 			() => (module);
/******/ 		__webpack_require__.d(getter, { a: getter });
/******/ 		return getter;
/******/ 	};
/******/ 	
/******/ 	/* webpack/runtime/define property getters */
/******/ 	// define getter/value functions for harmony exports
/******/ 	__webpack_require__.d = (exports, definition) => {
/******/ 		for(var key in definition) {
/******/ 			if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 				Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 			}
/******/ 		}
/******/ 	};
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	__webpack_require__.o = (obj, prop) => (Object.hasOwn(obj, prop));
/******/ 	
/************************************************************************/

;// external ["wp","apiFetch"]
const external_wp_apiFetch_namespaceObject = window["wp"]["apiFetch"];
var external_wp_apiFetch_default = /*#__PURE__*/__webpack_require__.n(external_wp_apiFetch_namespaceObject);
;// external ["wp","blockEditor"]
const external_wp_blockEditor_namespaceObject = window["wp"]["blockEditor"];
;// external ["wp","blocks"]
const external_wp_blocks_namespaceObject = window["wp"]["blocks"];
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
;// ./src/block/block.json
const block_namespaceObject = {"UU":"mdcwfb/form"};
;// ./src/block/shortcode.js
/**
 * Reads a [mdcwfb_form] shortcode, so a Shortcode block can be turned into an "MD Form" block.
 */

const SHORTCODE = /^\s*\[mdcwfb_form\b([^\]]*)\]\s*$/;

/**
 * Whether a text is exactly one [mdcwfb_form] shortcode.
 *
 * @param {string} text Text.
 * @return {boolean} Match.
 */
function isFormShortcode(text) {
  return SHORTCODE.test(String(text || ''));
}

/**
 * Block attributes with the same meaning as the shortcode's attributes (see Shortcode::render()).
 *
 * @param {string} text Shortcode.
 * @return {Object} Attributes.
 */
function fromShortcode(text) {
  const atts = {};
  const source = SHORTCODE.exec(String(text || ''))?.[1] || '';
  const pattern = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+))/g;
  for (const m of source.matchAll(pattern)) {
    atts[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4];
  }
  return {
    formId: Math.abs(parseInt(atts.id, 10)) || 0,
    display: atts.display === 'modal' ? 'modal' : 'inline',
    title: atts.title || atts.modal_title || '',
    showTitle: !['no', 'false', '0'].includes((atts.show_title || '').toLowerCase()),
    buttonText: atts.button_text || ''
  };
}
;// ./src/block/index.jsx
/**
 * The "MD Form" block. Its output on the site is rendered by PHP (Block::render()), through the
 * same code as the [mdcwfb_form] shortcode. The editor shows the real form as a disabled preview.
 */
/* eslint-disable import/no-unresolved -- These packages come from WordPress and are not bundled (see webpack.config.js). */



/* eslint-enable import/no-unresolved */







const {
  adminUrl = ''
} = window.MDCWFBAdmin || {};

/**
 * Loads a REST path. The result is ignored when the path changes or the block is removed first.
 *
 * @param {string} path REST path, or '' to load nothing.
 * @return {{data: *, error: string}} Result; both are empty while loading.
 */
function useRest(path) {
  const [result, setResult] = (0,external_wp_element_namespaceObject.useState)({
    path: ''
  });
  (0,external_wp_element_namespaceObject.useEffect)(() => {
    if (!path) {
      return undefined;
    }
    let active = true;
    external_wp_apiFetch_default()({
      path
    }).then(data => active && setResult({
      path,
      data
    }), error => active && setResult({
      path,
      error: error?.message || (0,external_wp_i18n_namespaceObject.__)('The forms could not be loaded.', 'md-codeworks-form-builder')
    }));
    return () => {
      active = false;
    };
  }, [path]);
  return result.path === path ? result : {};
}

/**
 * Preview of the chosen form.
 *
 * @param {Object} props            Props.
 * @param {Object} props.attributes Block attributes.
 * @param {Object} props.form       Form from the REST API: id, title and public config.
 */
function Preview({
  attributes,
  form
}) {
  if (attributes.display === 'modal') {
    return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
      className: "mdcwfb-root",
      children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("button", {
        type: "button",
        className: "mdcwfb-button mdcwfb-button--primary mdcwfb-trigger",
        children: attributes.buttonText || (0,external_wp_i18n_namespaceObject.__)('Open form', 'md-codeworks-form-builder')
      })
    });
  }
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
    className: "mdcwfb-root",
    children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("div", {
      className: "mdcwfb-card",
      children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(FormView, {
        data: {
          formId: form.id,
          title: attributes.title || form.title,
          showTitle: attributes.showTitle,
          formConfig: form.config
        },
        preview: true
      })
    })
  });
}

/**
 * Block in the editor.
 *
 * @param {Object}   props               Props.
 * @param {Object}   props.attributes    Attributes.
 * @param {Function} props.setAttributes Setter.
 */
function Edit({
  attributes,
  setAttributes
}) {
  const {
    formId,
    display,
    title,
    showTitle,
    buttonText
  } = attributes;
  const blockProps = (0,external_wp_blockEditor_namespaceObject.useBlockProps)();
  const list = useRest('/mdcwfb/v1/forms');
  const form = useRest(formId ? `/mdcwfb/v1/forms/${formId}` : '');
  const forms = list.data || [];
  const isModal = display === 'modal';
  const picker = /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.SelectControl, {
    __nextHasNoMarginBottom: true,
    __next40pxDefaultSize: true,
    label: (0,external_wp_i18n_namespaceObject.__)('Form', 'md-codeworks-form-builder'),
    value: String(formId || ''),
    options: [{
      value: '',
      label: (0,external_wp_i18n_namespaceObject.__)('Select a form', 'md-codeworks-form-builder')
    }, ...forms.map(f => ({
      value: String(f.id),
      label: f.title
    }))],
    onChange: value => setAttributes({
      formId: Number(value) || 0
    })
  });
  const controls = /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_blockEditor_namespaceObject.InspectorControls, {
    children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)(external_wp_components_namespaceObject.PanelBody, {
      title: (0,external_wp_i18n_namespaceObject.__)('Form', 'md-codeworks-form-builder'),
      children: [picker, formId > 0 && adminUrl && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)("p", {
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.ExternalLink, {
          href: `${adminUrl}post.php?post=${formId}&action=edit`,
          children: (0,external_wp_i18n_namespaceObject.__)('Edit this form', 'md-codeworks-form-builder')
        })
      }), /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.SelectControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Display', 'md-codeworks-form-builder'),
        value: display,
        options: [{
          value: 'inline',
          label: (0,external_wp_i18n_namespaceObject.__)('Inline form', 'md-codeworks-form-builder')
        }, {
          value: 'modal',
          label: (0,external_wp_i18n_namespaceObject.__)('Button that opens a popup', 'md-codeworks-form-builder')
        }],
        onChange: value => setAttributes({
          display: value
        })
      }), isModal && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Button text', 'md-codeworks-form-builder'),
        value: buttonText,
        placeholder: (0,external_wp_i18n_namespaceObject.__)('Open form', 'md-codeworks-form-builder'),
        onChange: value => setAttributes({
          buttonText: value
        })
      }), !isModal && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.ToggleControl, {
        __nextHasNoMarginBottom: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Show title', 'md-codeworks-form-builder'),
        checked: showTitle,
        onChange: value => setAttributes({
          showTitle: value
        })
      }), (isModal || showTitle) && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.TextControl, {
        __nextHasNoMarginBottom: true,
        __next40pxDefaultSize: true,
        label: (0,external_wp_i18n_namespaceObject.__)('Title', 'md-codeworks-form-builder'),
        value: title,
        placeholder: form.data?.title || '',
        help: (0,external_wp_i18n_namespaceObject.__)('Leave empty to use the name of the form.', 'md-codeworks-form-builder'),
        onChange: value => setAttributes({
          title: value
        })
      })]
    })
  });
  if (formId && form.data) {
    return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
      ...blockProps,
      children: [controls, /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Disabled, {
        children: /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(Preview, {
          attributes: attributes,
          form: form.data
        }, formId)
      })]
    });
  }
  const error = list.error || form.error;
  const loading = !error && (!list.data || formId > 0);
  return /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)("div", {
    ...blockProps,
    children: [controls, /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsxs)(external_wp_components_namespaceObject.Placeholder, {
      icon: "feedback",
      label: (0,external_wp_i18n_namespaceObject.__)('MD Form', 'md-codeworks-form-builder'),
      instructions: list.data && !forms.length ? (0,external_wp_i18n_namespaceObject.__)('There are no published forms yet.', 'md-codeworks-form-builder') : (0,external_wp_i18n_namespaceObject.__)('Choose the form to show here.', 'md-codeworks-form-builder'),
      children: [error && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Notice, {
        status: "error",
        isDismissible: false,
        children: error
      }), loading && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.Spinner, {}), !loading && forms.length > 0 && picker, list.data && !forms.length && adminUrl && /*#__PURE__*/(0,external_ReactJSXRuntime_namespaceObject.jsx)(external_wp_components_namespaceObject.ExternalLink, {
        href: `${adminUrl}post-new.php?post_type=mdcwfb_form`,
        children: (0,external_wp_i18n_namespaceObject.__)('Create a form', 'md-codeworks-form-builder')
      })]
    })]
  });
}
;(0,external_wp_blocks_namespaceObject.registerBlockType)(block_namespaceObject.UU, {
  edit: Edit,
  // Rendered by PHP.
  save: () => null,
  transforms: {
    from: [{
      type: 'block',
      blocks: ['core/shortcode'],
      isMatch: ({
        text
      }) => isFormShortcode(text),
      transform: ({
        text
      }) => (0,external_wp_blocks_namespaceObject.createBlock)(block_namespaceObject.UU, fromShortcode(text))
    }]
  }
});
/******/ })()
;