/**
 * Builder data helpers: field types, defaults, IDs and names.
 */
import { __ } from '@wordpress/i18n';

/** Field types from PHP (Fields::types()), with a fallback for safety. */
export const FIELD_TYPES = window.MDCWFBAdmin?.fieldTypes || {
	text: { label: 'Text', group: 'basic', sub: true },
};

export const GROUPS = [
	{ id: 'basic', label: __( 'Basic', 'md-codeworks-form-builder' ) },
	{ id: 'choice', label: __( 'Choices', 'md-codeworks-form-builder' ) },
	{ id: 'datetime', label: __( 'Date & time', 'md-codeworks-form-builder' ) },
	{ id: 'advanced', label: __( 'Advanced', 'md-codeworks-form-builder' ) },
];

export const TYPE_ICONS = {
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
	repeater: 'controls-repeat',
};

export const OPERATORS = [
	{ value: 'equals', label: __( 'is', 'md-codeworks-form-builder' ) },
	{ value: 'not_equals', label: __( 'is not', 'md-codeworks-form-builder' ) },
	{ value: 'contains', label: __( 'contains', 'md-codeworks-form-builder' ) },
	{
		value: 'not_empty',
		label: __( 'is filled in', 'md-codeworks-form-builder' ),
	},
	{ value: 'empty', label: __( 'is empty', 'md-codeworks-form-builder' ) },
];

export const CHOICE_TYPES = [ 'select', 'radio', 'checkbox' ];

/**
 * Random ID.
 *
 * @param {string} prefix Prefix.
 * @return {string} ID.
 */
export function uid( prefix ) {
	return `${ prefix }_${ Math.random().toString( 36 ).slice( 2, 9 ) }`;
}

/**
 * Turns a label into a field name (lowercase letters, digits and underscores).
 *
 * @param {string} value Text.
 * @return {string} Name.
 */
export function slugify( value ) {
	return String( value || '' )
		.normalize( 'NFD' )
		.replace( /[̀-ͯ]/g, '' )
		.toLowerCase()
		.replace( /[^a-z0-9_]+/g, '_' )
		.replace( /^_+|_+$/g, '' )
		.slice( 0, 60 );
}

/**
 * Default label of a new field.
 *
 * @param {string} type Type.
 * @return {string} Label.
 */
function defaultLabel( type ) {
	return (
		FIELD_TYPES[ type ]?.label ||
		__( 'New field', 'md-codeworks-form-builder' )
	);
}

/**
 * A new field of a type, with a name that is unique among `taken`.
 *
 * @param {string}   type  Type.
 * @param {string[]} taken Names already used.
 * @return {Object} Field.
 */
export function createField( type, taken = [] ) {
	const label = defaultLabel( type );
	return {
		id: uid( 'field' ),
		label,
		name: uniqueName( slugify( label ) || 'field', taken ),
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
		options: CHOICE_TYPES.includes( type )
			? [
					__( 'Option 1', 'md-codeworks-form-builder' ),
					__( 'Option 2', 'md-codeworks-form-builder' ),
					__( 'Option 3', 'md-codeworks-form-builder' ),
				]
			: [],
		conditions: [],
		subFields:
			type === 'repeater'
				? [
						{
							...createField( 'text' ),
							label: __( 'Item', 'md-codeworks-form-builder' ),
							name: 'item',
						},
					]
				: [],
	};
}

/**
 * Appends _2, _3… until the name is free.
 *
 * @param {string}   base  Wanted name.
 * @param {string[]} taken Names in use.
 * @return {string} Name.
 */
export function uniqueName( base, taken ) {
	let name = base || 'field';
	let i = 2;
	while ( taken.includes( name ) ) {
		name = `${ base }_${ i++ }`;
	}
	return name;
}

/**
 * All top-level field names of a form.
 *
 * @param {Array} steps Steps.
 * @return {string[]} Names.
 */
export function allNames( steps ) {
	return ( steps || [] ).flatMap( ( step ) =>
		( step.fields || [] ).map( ( f ) => f.name )
	);
}

/**
 * Fields that can drive a condition (no files or repeaters).
 *
 * @param {Array}  steps     Steps.
 * @param {string} excludeId Field to leave out (the one being edited).
 * @return {Object[]} Fields.
 */
export function conditionSources( steps, excludeId ) {
	return ( steps || [] )
		.flatMap( ( step ) => step.fields || [] )
		.filter(
			( f ) =>
				f.id !== excludeId &&
				! [ 'file', 'repeater' ].includes( f.type )
		);
}

/**
 * Moves an item in a list.
 *
 * @param {Array}  list List.
 * @param {number} from From index.
 * @param {number} to   To index.
 * @return {Array} New list.
 */
export function move( list, from, to ) {
	const next = [ ...list ];
	const [ item ] = next.splice( from, 1 );
	next.splice( to, 0, item );
	return next;
}
