/**
 * Field rules shared by the public form and the builder preview.
 *
 * Mirrors includes/class-fields.php. The PHP side is the authority: every submission is validated
 * on the server again, so these checks only give visitors instant feedback.
 */
import { __, sprintf } from '@wordpress/i18n';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Pads a number to two digits.
 * @param n
 */
const pad = ( n ) => String( n ).padStart( 2, '0' );

/**
 * Formats a Date as YYYY-MM-DD in local time.
 *
 * @param {Date} date Date.
 * @return {string} ISO date.
 */
export function toIsoDate( date ) {
	return `${ date.getFullYear() }-${ pad( date.getMonth() + 1 ) }-${ pad( date.getDate() ) }`;
}

/**
 * Parses a strict YYYY-MM-DD string into a local Date, or null.
 *
 * @param {string} value Value.
 * @return {Date|null} Date.
 */
export function parseIsoDate( value ) {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec( String( value || '' ) );
	if ( ! m ) {
		return null;
	}
	const date = new Date(
		Number( m[ 1 ] ),
		Number( m[ 2 ] ) - 1,
		Number( m[ 3 ] )
	);
	return date.getMonth() === Number( m[ 2 ] ) - 1 ? date : null;
}

/**
 * Resolves a date rule ("", "today", "+7", "-1" or YYYY-MM-DD) to YYYY-MM-DD, or "".
 *
 * @param {string} rule Rule.
 * @return {string} Date or "".
 */
export function resolveDateRule( rule ) {
	const value = String( rule || '' )
		.trim()
		.toLowerCase();
	if ( ! value ) {
		return '';
	}
	if ( parseIsoDate( value ) ) {
		return value;
	}
	const today = new Date();
	today.setHours( 0, 0, 0, 0 );
	if ( value === 'today' ) {
		return toIsoDate( today );
	}
	if ( /^[+-]\d{1,4}$/.test( value ) ) {
		today.setDate( today.getDate() + Number( value ) );
		return toIsoDate( today );
	}
	return '';
}

/**
 * Parses HH:MM into minutes after midnight, or null.
 *
 * @param {string} value Value.
 * @return {number|null} Minutes.
 */
export function parseTime( value ) {
	const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec( String( value || '' ) );
	return m ? Number( m[ 1 ] ) * 60 + Number( m[ 2 ] ) : null;
}

/**
 * Minutes after midnight as HH:MM.
 *
 * @param {number} minutes Minutes.
 * @return {string} Time.
 */
export function minutesToTime( minutes ) {
	return `${ pad( Math.floor( minutes / 60 ) ) }:${ pad( minutes % 60 ) }`;
}

/**
 * Formats YYYY-MM-DD for people, in the page language.
 *
 * @param {string} value  Date.
 * @param {string} locale BCP 47 locale.
 * @param {Object} opts   Intl options.
 * @return {string} Text.
 */
export function formatDate( value, locale, opts = { dateStyle: 'long' } ) {
	const date = parseIsoDate( value );
	if ( ! date ) {
		return value || '';
	}
	try {
		return new Intl.DateTimeFormat( locale || undefined, opts ).format(
			date
		);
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
export function formatTime( value, locale ) {
	const minutes = parseTime( value );
	if ( minutes === null ) {
		return value || '';
	}
	const date = new Date(
		2000,
		0,
		1,
		Math.floor( minutes / 60 ),
		minutes % 60
	);
	try {
		return new Intl.DateTimeFormat( locale || undefined, {
			hour: 'numeric',
			minute: '2-digit',
		} ).format( date );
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
export function timeSlots( field ) {
	const step = Math.max( 1, Number( field.timeStep ) || 15 );
	const start = parseTime( field.minTime ) ?? 0;
	const end = parseTime( field.maxTime ) ?? 23 * 60 + 59;
	const slots = [];
	for ( let m = start; m <= end && slots.length < 1440; m += step ) {
		slots.push( minutesToTime( m ) );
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
export function dateBlockReason( field, iso ) {
	const min = resolveDateRule( field.minDate );
	const max = resolveDateRule( field.maxDate );
	if ( min && iso < min ) {
		return 'min';
	}
	if ( max && iso > max ) {
		return 'max';
	}
	const date = parseIsoDate( iso );
	if (
		field.disableWeekends &&
		date &&
		( date.getDay() === 0 || date.getDay() === 6 )
	) {
		return 'weekend';
	}
	if ( ( field.disabledDates || [] ).includes( iso ) ) {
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
function conditionPasses( condition, values ) {
	const raw = values?.[ condition.field ];
	const actual = Array.isArray( raw ) ? raw.join( ',' ) : String( raw ?? '' );
	const expected = String( condition.value ?? '' );
	switch ( condition.operator ) {
		case 'not_equals':
			return actual !== expected;
		case 'contains':
			return actual.includes( expected );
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
export function isVisible( field, values ) {
	return ( field.conditions || [] ).every( ( c ) =>
		conditionPasses( c, values )
	);
}

/**
 * Steps with their visible fields; steps with no visible field are skipped.
 *
 * @param {Array}  steps  Steps.
 * @param {Object} values Values.
 * @return {Array} Steps.
 */
export function visibleSteps( steps, values ) {
	return ( steps || [] )
		.map( ( step ) => ( {
			...step,
			fields: ( step.fields || [] ).filter( ( f ) =>
				isVisible( f, values )
			),
		} ) )
		.filter( ( step ) => step.fields.length > 0 );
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
export function validateValue( field, value, label, locale ) {
	const empty = Array.isArray( value )
		? value.length === 0
		: String( value ?? '' ).trim() === '';
	if ( empty ) {
		/* translators: %s: field label. */
		return field.required
			? sprintf(
					__( '%s is required.', 'md-codeworks-form-builder' ),
					label
				)
			: '';
	}
	switch ( field.type ) {
		case 'email':
			/* translators: %s: field label. */
			return EMAIL.test( String( value ) )
				? ''
				: sprintf(
						__(
							'%s must be a valid email address.',
							'md-codeworks-form-builder'
						),
						label
					);
		case 'number':
			/* translators: %s: field label. */
			return Number.isFinite( Number( value ) )
				? ''
				: sprintf(
						__(
							'%s must be a number.',
							'md-codeworks-form-builder'
						),
						label
					);
		case 'file':
			return value.length >
				Math.max( 1, field.multiple ? field.maxFiles : 1 )
				? /* translators: %s: field label. */
					sprintf(
						__(
							'Too many files for %s.',
							'md-codeworks-form-builder'
						),
						label
					)
				: '';
		case 'date':
		case 'calendar': {
			if ( ! parseIsoDate( value ) ) {
				/* translators: %s: field label. */
				return sprintf(
					__(
						'%s must be a valid date.',
						'md-codeworks-form-builder'
					),
					label
				);
			}
			const reason = dateBlockReason( field, value );
			if ( reason === 'min' ) {
				/* translators: 1: field label, 2: earliest date. */
				return sprintf(
					__(
						'%1$s must be on or after %2$s.',
						'md-codeworks-form-builder'
					),
					label,
					formatDate( resolveDateRule( field.minDate ), locale )
				);
			}
			if ( reason === 'max' ) {
				/* translators: 1: field label, 2: latest date. */
				return sprintf(
					__(
						'%1$s must be on or before %2$s.',
						'md-codeworks-form-builder'
					),
					label,
					formatDate( resolveDateRule( field.maxDate ), locale )
				);
			}
			if ( reason === 'weekend' ) {
				/* translators: %s: field label. */
				return sprintf(
					__(
						'%s cannot be on a weekend.',
						'md-codeworks-form-builder'
					),
					label
				);
			}
			if ( reason === 'blocked' ) {
				/* translators: %s: field label. */
				return sprintf(
					__(
						'The chosen date for %s is not available.',
						'md-codeworks-form-builder'
					),
					label
				);
			}
			return '';
		}
		case 'time': {
			const minutes = parseTime( value );
			if ( minutes === null ) {
				/* translators: %s: field label. */
				return sprintf(
					__(
						'%s must be a valid time.',
						'md-codeworks-form-builder'
					),
					label
				);
			}
			const min = parseTime( field.minTime );
			const max = parseTime( field.maxTime );
			if ( min !== null && minutes < min ) {
				/* translators: 1: field label, 2: earliest time. */
				return sprintf(
					__(
						'%1$s must be at or after %2$s.',
						'md-codeworks-form-builder'
					),
					label,
					formatTime( field.minTime, locale )
				);
			}
			if ( max !== null && minutes > max ) {
				/* translators: 1: field label, 2: latest time. */
				return sprintf(
					__(
						'%1$s must be at or before %2$s.',
						'md-codeworks-form-builder'
					),
					label,
					formatTime( field.maxTime, locale )
				);
			}
			const step = Math.max( 1, Number( field.timeStep ) || 1 );
			if ( step > 1 && ( minutes - ( min ?? 0 ) ) % step !== 0 ) {
				/* translators: 1: field label, 2: number of minutes. */
				return sprintf(
					__(
						'%1$s must be in steps of %2$d minutes.',
						'md-codeworks-form-builder'
					),
					label,
					step
				);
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
export function validateField( field, value, values, locale ) {
	if ( ! isVisible( field, values ) ) {
		return '';
	}
	const label = field.label || field.name;
	const message = validateValue( field, value, label, locale );
	if ( message || field.type !== 'repeater' ) {
		return message;
	}
	const rows = Array.isArray( value ) ? value : [];
	for ( let i = 0; i < rows.length; i++ ) {
		for ( const sub of field.subFields || [] ) {
			if ( ! isVisible( sub, { ...values, ...rows[ i ] } ) ) {
				continue;
			}
			/* translators: 1: repeater label, 2: row number, 3: sub-field label. */
			const subLabel = sprintf(
				__( '%1$s (row %2$d): %3$s', 'md-codeworks-form-builder' ),
				label,
				i + 1,
				sub.label || sub.name
			);
			const subMessage = validateValue(
				sub,
				rows[ i ][ sub.name ],
				subLabel,
				locale
			);
			if ( subMessage ) {
				return subMessage;
			}
		}
	}
	return '';
}
