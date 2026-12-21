/**
 * Settings panel of one field, shown when its card is open in the builder.
 */
import {
	Button,
	SelectControl,
	TextControl,
	TextareaControl,
	ToggleControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { formatTime, resolveDateRule, formatDate } from '../shared/rules';
import {
	CHOICE_TYPES,
	FIELD_TYPES,
	OPERATORS,
	createField,
	slugify,
	uniqueName,
} from './model';

/**
 * Segmented control (two to four options).
 *
 * @param {Object}   props          Props.
 * @param {string}   props.label    Label.
 * @param {string}   props.value    Value.
 * @param {Array}    props.options  {value,label}[].
 * @param {Function} props.onChange Change.
 */
export function Segmented( { label, value, options, onChange } ) {
	return (
		<div className="mdcwfb-segmented-field">
			{ label && <span className="mdcwfb-control-label">{ label }</span> }
			<div
				className="mdcwfb-segmented"
				role="radiogroup"
				aria-label={ label }
			>
				{ options.map( ( option ) => (
					<button
						type="button"
						key={ option.value }
						role="radio"
						aria-checked={ value === option.value }
						className={ value === option.value ? 'is-active' : '' }
						onClick={ () => onChange( option.value ) }
					>
						{ option.label }
					</button>
				) ) }
			</div>
		</div>
	);
}

/**
 * Date rule input with quick presets.
 *
 * @param {Object}   props          Props.
 * @param {string}   props.label    Label.
 * @param {string}   props.value    Rule.
 * @param {Function} props.onChange Change.
 */
function DateRule( { label, value, onChange } ) {
	const presets = [
		{ value: '', label: __( 'Any', 'md-codeworks-form-builder' ) },
		{ value: 'today', label: __( 'Today', 'md-codeworks-form-builder' ) },
		{ value: '+1', label: __( 'Tomorrow', 'md-codeworks-form-builder' ) },
		{ value: '+30', label: __( 'In 30 days', 'md-codeworks-form-builder' ) },
	];
	const resolved = resolveDateRule( value );
	return (
		<div className="mdcwfb-date-rule">
			<TextControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ label }
				value={ value || '' }
				placeholder={ __( 'Any date', 'md-codeworks-form-builder' ) }
				onChange={ ( next ) => onChange( next.trim() ) }
				help={
					resolved
						? /* translators: %s: a date. */
							sprintf(
								__(
									'Currently %s',
									'md-codeworks-form-builder'
								),
								formatDate( resolved )
							)
						: sprintf(
								/* translators: %s: an example date such as 2027-03-31. */
								__(
									'today, +7 (days from today), or a date like %s',
									'md-codeworks-form-builder'
								),
								'2027-03-31'
							)
				}
			/>
			<div className="mdcwfb-chips">
				{ presets.map( ( preset ) => (
					<button
						type="button"
						key={ preset.label }
						className={ `mdcwfb-chip${ ( value || '' ) === preset.value ? ' is-active' : '' }` }
						onClick={ () => onChange( preset.value ) }
					>
						{ preset.label }
					</button>
				) ) }
			</div>
		</div>
	);
}

/**
 * Conditional logic rows.
 *
 * @param {Object}   props          Props.
 * @param {Object}   props.field    Field.
 * @param {Array}    props.sources  Fields that can be compared.
 * @param {Function} props.onChange Change (patch).
 */
function Conditions( { field, sources, onChange } ) {
	const conditions = field.conditions || [];
	const update = ( index, patch ) =>
		onChange( {
			conditions: conditions.map( ( c, i ) =>
				i === index ? { ...c, ...patch } : c
			),
		} );

	if ( ! sources.length ) {
		return (
			<p className="mdcwfb-muted">
				{ __(
					'Add another field first: conditions compare this field with other fields.',
					'md-codeworks-form-builder'
				) }
			</p>
		);
	}

	return (
		<div className="mdcwfb-conditions">
			<p className="mdcwfb-muted">
				{ conditions.length
					? __(
							'Show this field only when all of these are true:',
							'md-codeworks-form-builder'
						)
					: __(
							'This field is always shown.',
							'md-codeworks-form-builder'
						) }
			</p>
			{ conditions.map( ( condition, index ) => {
				const source = sources.find(
					( s ) => s.name === condition.field
				);
				const needsValue = ! [ 'empty', 'not_empty' ].includes(
					condition.operator
				);
				return (
					<div className="mdcwfb-condition" key={ index }>
						<SelectControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __( 'Field', 'md-codeworks-form-builder' ) }
							hideLabelFromVision
							value={ condition.field }
							options={ [
								{
									value: '',
									label: __(
										'Choose a field',
										'md-codeworks-form-builder'
									),
								},
								...sources.map( ( s ) => ( {
									value: s.name,
									label: s.label || s.name,
								} ) ),
							] }
							onChange={ ( value ) =>
								update( index, { field: value } )
							}
						/>
						<SelectControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __( 'Rule', 'md-codeworks-form-builder' ) }
							hideLabelFromVision
							value={ condition.operator }
							options={ OPERATORS }
							onChange={ ( value ) =>
								update( index, { operator: value } )
							}
						/>
						{ needsValue &&
						source &&
						CHOICE_TYPES.includes( source.type ) &&
						source.type !== 'checkbox' ? (
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __(
									'Value',
									'md-codeworks-form-builder'
								) }
								hideLabelFromVision
								value={ condition.value }
								options={ [
									{ value: '', label: '—' },
									...( source.options || [] ).map(
										( o ) => ( { value: o, label: o } )
									),
								] }
								onChange={ ( value ) =>
									update( index, { value } )
								}
							/>
						) : (
							<TextControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __(
									'Value',
									'md-codeworks-form-builder'
								) }
								hideLabelFromVision
								disabled={ ! needsValue }
								placeholder={
									needsValue
										? __(
												'Value',
												'md-codeworks-form-builder'
											)
										: ''
								}
								value={ needsValue ? condition.value : '' }
								onChange={ ( value ) =>
									update( index, { value } )
								}
							/>
						) }
						<Button
							icon="no-alt"
							label={ __(
								'Remove condition',
								'md-codeworks-form-builder'
							) }
							isDestructive
							onClick={ () =>
								onChange( {
									conditions: conditions.filter(
										( _, i ) => i !== index
									),
								} )
							}
						/>
					</div>
				);
			} ) }
			<Button
				variant="secondary"
				icon="plus-alt2"
				onClick={ () =>
					onChange( {
						conditions: [
							...conditions,
							{
								field: sources[ 0 ].name,
								operator: 'equals',
								value: '',
							},
						],
					} )
				}
			>
				{ __( 'Add condition', 'md-codeworks-form-builder' ) }
			</Button>
		</div>
	);
}

/**
 * Sub-fields of a repeater.
 *
 * @param {Object}   props          Props.
 * @param {Object}   props.field    Repeater.
 * @param {Function} props.onChange Change (patch).
 */
function SubFields( { field, onChange } ) {
	const subs = field.subFields || [];
	const [ open, setOpen ] = useState( '' );
	const subTypes = Object.entries( FIELD_TYPES ).filter(
		( [ , t ] ) => t.sub
	);
	const update = ( id, patch ) =>
		onChange( {
			subFields: subs.map( ( s ) =>
				s.id === id ? { ...s, ...patch } : s
			),
		} );

	return (
		<div className="mdcwfb-subfields">
			{ subs.map( ( sub, index ) => (
				<div
					className={ `mdcwfb-subfield${ open === sub.id ? ' is-open' : '' }` }
					key={ sub.id }
				>
					<div className="mdcwfb-subfield__head">
						<button
							type="button"
							className="mdcwfb-subfield__toggle"
							aria-expanded={ open === sub.id }
							onClick={ () =>
								setOpen( open === sub.id ? '' : sub.id )
							}
						>
							<span
								className={ `dashicons dashicons-arrow-${ open === sub.id ? 'down' : 'right' }-alt2` }
								aria-hidden="true"
							/>
							<strong>{ sub.label || sub.name }</strong>
							<span className="mdcwfb-type-chip">
								{ FIELD_TYPES[ sub.type ]?.label || sub.type }
							</span>
						</button>
						<Button
							size="small"
							icon="arrow-up-alt2"
							label={ __(
								'Move up',
								'md-codeworks-form-builder'
							) }
							disabled={ index === 0 }
							onClick={ () =>
								onChange( {
									subFields: swap( subs, index, index - 1 ),
								} )
							}
						/>
						<Button
							size="small"
							icon="arrow-down-alt2"
							label={ __(
								'Move down',
								'md-codeworks-form-builder'
							) }
							disabled={ index === subs.length - 1 }
							onClick={ () =>
								onChange( {
									subFields: swap( subs, index, index + 1 ),
								} )
							}
						/>
						<Button
							size="small"
							icon="trash"
							isDestructive
							label={ __( 'Delete', 'md-codeworks-form-builder' ) }
							onClick={ () =>
								onChange( {
									subFields: subs.filter(
										( s ) => s.id !== sub.id
									),
								} )
							}
						/>
					</div>
					{ open === sub.id && (
						<div className="mdcwfb-subfield__body">
							<FieldEditor
								field={ sub }
								isSub
								siblingNames={ subs
									.filter( ( s ) => s.id !== sub.id )
									.map( ( s ) => s.name ) }
								sources={ subs.filter(
									( s ) => s.id !== sub.id
								) }
								onChange={ ( patch ) =>
									update( sub.id, patch )
								}
							/>
						</div>
					) }
				</div>
			) ) }
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Add a sub-field', 'md-codeworks-form-builder' ) }
				value=""
				options={ [
					{
						value: '',
						label: __(
							'Choose a type…',
							'md-codeworks-form-builder'
						),
					},
					...subTypes.map( ( [ value, t ] ) => ( {
						value,
						label: t.label,
					} ) ),
				] }
				onChange={ ( type ) => {
					if ( ! type ) {
						return;
					}
					const sub = createField(
						type,
						subs.map( ( s ) => s.name )
					);
					onChange( { subFields: [ ...subs, sub ] } );
					setOpen( sub.id );
				} }
			/>
		</div>
	);
}

function swap( list, a, b ) {
	const next = [ ...list ];
	[ next[ a ], next[ b ] ] = [ next[ b ], next[ a ] ];
	return next;
}

const TIME_STEPS = [ 5, 10, 15, 20, 30, 45, 60, 90, 120 ];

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
export function FieldEditor( {
	field,
	isSub = false,
	siblingNames = [],
	sources = [],
	onChange,
} ) {
	const [ tab, setTab ] = useState( 'general' );
	const type = field.type;
	const types = Object.entries( FIELD_TYPES ).filter(
		( [ , t ] ) => ! isSub || t.sub
	);
	const hasPlaceholder = ! [
		'radio',
		'checkbox',
		'calendar',
		'file',
		'repeater',
	].includes( type );
	const optionsTab = {
		select: __( 'Options', 'md-codeworks-form-builder' ),
		radio: __( 'Options', 'md-codeworks-form-builder' ),
		checkbox: __( 'Options', 'md-codeworks-form-builder' ),
		date: __( 'Dates', 'md-codeworks-form-builder' ),
		calendar: __( 'Dates', 'md-codeworks-form-builder' ),
		time: __( 'Times', 'md-codeworks-form-builder' ),
		file: __( 'Files', 'md-codeworks-form-builder' ),
		repeater: __( 'Sub-fields', 'md-codeworks-form-builder' ),
	}[ type ];
	const tabs = [
		{ id: 'general', label: __( 'General', 'md-codeworks-form-builder' ) },
		optionsTab && { id: 'options', label: optionsTab },
		{
			id: 'logic',
			label: field.conditions?.length
				? sprintf(
						'%1$s (%2$d)',
						__( 'Logic', 'md-codeworks-form-builder' ),
						field.conditions.length
					)
				: __( 'Logic', 'md-codeworks-form-builder' ),
		},
	].filter( Boolean );
	const activeTab = tabs.some( ( t ) => t.id === tab ) ? tab : 'general';
	const duplicate = siblingNames.includes( field.name );

	const setLabel = ( label ) => {
		// Keep the name in step with the label until the name is edited by hand.
		const auto =
			! field.name ||
			field.name === slugify( field.label ) ||
			field.name.startsWith( slugify( field.label ) + '_' );
		onChange(
			auto
				? {
						label,
						name: uniqueName(
							slugify( label ) || 'field',
							siblingNames
						),
					}
				: { label }
		);
	};

	return (
		<div className="mdcwfb-editor">
			<div className="mdcwfb-tabs mdcwfb-tabs--small" role="tablist">
				{ tabs.map( ( t ) => (
					<button
						type="button"
						role="tab"
						key={ t.id }
						aria-selected={ activeTab === t.id }
						className={ activeTab === t.id ? 'is-active' : '' }
						onClick={ () => setTab( t.id ) }
					>
						{ t.label }
					</button>
				) ) }
			</div>

			{ activeTab === 'general' && (
				<div className="mdcwfb-form-grid">
					<TextControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Label', 'md-codeworks-form-builder' ) }
						value={ field.label }
						onChange={ setLabel }
					/>
					<SelectControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Type', 'md-codeworks-form-builder' ) }
						value={ type }
						options={ types.map( ( [ value, t ] ) => ( {
							value,
							label: t.label,
						} ) ) }
						onChange={ ( next ) => {
							const fresh = createField( next );
							onChange( {
								type: next,
								options:
									CHOICE_TYPES.includes( next ) &&
									! field.options?.length
										? fresh.options
										: field.options,
								subFields:
									next === 'repeater' &&
									! field.subFields?.length
										? fresh.subFields
										: field.subFields,
								multiple:
									next === 'file' ? true : field.multiple,
								minTime:
									next === 'time' && ! field.minTime
										? fresh.minTime
										: field.minTime,
								maxTime:
									next === 'time' && ! field.maxTime
										? fresh.maxTime
										: field.maxTime,
							} );
						} }
					/>
					<TextControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Field name', 'md-codeworks-form-builder' ) }
						value={ field.name }
						onChange={ ( name ) =>
							onChange( { name: slugify( name ) } )
						}
						help={
							duplicate
								? __(
										'Another field already uses this name. It will get a number added when you save.',
										'md-codeworks-form-builder'
									)
								: __(
										'Used in entries and conditions.',
										'md-codeworks-form-builder'
									)
						}
						className={ duplicate ? 'has-warning' : '' }
					/>
					{ hasPlaceholder ? (
						<TextControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __(
								'Placeholder',
								'md-codeworks-form-builder'
							) }
							value={ field.placeholder }
							onChange={ ( placeholder ) =>
								onChange( { placeholder } )
							}
						/>
					) : (
						<span />
					) }
					<div className="mdcwfb-span-2">
						<TextControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __(
								'Help text',
								'md-codeworks-form-builder'
							) }
							value={ field.description }
							onChange={ ( description ) =>
								onChange( { description } )
							}
							placeholder={ __(
								'Shown under the label',
								'md-codeworks-form-builder'
							) }
						/>
					</div>
					{ ! [ 'calendar', 'repeater' ].includes( type ) && (
						<Segmented
							label={ __( 'Width', 'md-codeworks-form-builder' ) }
							value={ field.width === 'half' ? 'half' : 'full' }
							options={ [
								{
									value: 'full',
									label: __(
										'Full',
										'md-codeworks-form-builder'
									),
								},
								{
									value: 'half',
									label: __(
										'Half',
										'md-codeworks-form-builder'
									),
								},
							] }
							onChange={ ( width ) => onChange( { width } ) }
						/>
					) }
					<div className="mdcwfb-toggles">
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Required',
								'md-codeworks-form-builder'
							) }
							checked={ !! field.required }
							onChange={ ( required ) =>
								onChange( { required } )
							}
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Hide label',
								'md-codeworks-form-builder'
							) }
							checked={ !! field.hideLabel }
							onChange={ ( hideLabel ) =>
								onChange( { hideLabel } )
							}
						/>
					</div>
				</div>
			) }

			{ activeTab === 'options' && CHOICE_TYPES.includes( type ) && (
				<TextareaControl
					__nextHasNoMarginBottom
					label={ __( 'Options', 'md-codeworks-form-builder' ) }
					help={ __(
						'One option per line.',
						'md-codeworks-form-builder'
					) }
					rows={ 6 }
					value={ ( field.options || [] ).join( '\n' ) }
					onChange={ ( text ) =>
						onChange( { options: text.split( '\n' ) } )
					}
					onBlur={ () =>
						onChange( {
							options: ( field.options || [] )
								.map( ( o ) => o.trim() )
								.filter( Boolean ),
						} )
					}
				/>
			) }

			{ activeTab === 'options' &&
				( type === 'date' || type === 'calendar' ) && (
					<div className="mdcwfb-form-grid">
						<DateRule
							label={ __(
								'Earliest date',
								'md-codeworks-form-builder'
							) }
							value={ field.minDate }
							onChange={ ( minDate ) => onChange( { minDate } ) }
						/>
						<DateRule
							label={ __(
								'Latest date',
								'md-codeworks-form-builder'
							) }
							value={ field.maxDate }
							onChange={ ( maxDate ) => onChange( { maxDate } ) }
						/>
						<div className="mdcwfb-span-2">
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __(
									'Block weekends (Saturday and Sunday)',
									'md-codeworks-form-builder'
								) }
								checked={ !! field.disableWeekends }
								onChange={ ( disableWeekends ) =>
									onChange( { disableWeekends } )
								}
							/>
						</div>
						<div className="mdcwfb-span-2">
							<TextareaControl
								__nextHasNoMarginBottom
								label={ __(
									'Blocked dates',
									'md-codeworks-form-builder'
								) }
								help={ __(
									'One date per line, as YYYY-MM-DD (for example holidays or fully booked days).',
									'md-codeworks-form-builder'
								) }
								rows={ 3 }
								value={ ( field.disabledDates || [] ).join(
									'\n'
								) }
								onChange={ ( text ) =>
									onChange( {
										disabledDates: text
											.split( /[\n,]/ )
											.map( ( d ) => d.trim() )
											.filter(
												( d, i, list ) =>
													d || i === list.length - 1
											),
									} )
								}
								onBlur={ () =>
									onChange( {
										disabledDates: (
											field.disabledDates || []
										).filter( ( d ) =>
											/^\d{4}-\d{2}-\d{2}$/.test( d )
										),
									} )
								}
							/>
						</div>
						{ type === 'date' && field.disableWeekends && (
							<p className="mdcwfb-muted mdcwfb-span-2">
								{ __(
									"Tip: browsers' date pickers cannot grey out weekends. Visitors get a message instead. Use the Calendar field to show blocked days.",
									'md-codeworks-form-builder'
								) }
							</p>
						) }
					</div>
				) }

			{ activeTab === 'options' && type === 'time' && (
				<div className="mdcwfb-form-grid">
					<TextControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						type="time"
						label={ __(
							'Earliest time',
							'md-codeworks-form-builder'
						) }
						value={ field.minTime }
						onChange={ ( minTime ) => onChange( { minTime } ) }
					/>
					<TextControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						type="time"
						label={ __(
							'Latest time',
							'md-codeworks-form-builder'
						) }
						value={ field.maxTime }
						onChange={ ( maxTime ) => onChange( { maxTime } ) }
					/>
					<SelectControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Interval', 'md-codeworks-form-builder' ) }
						value={ String( field.timeStep || 30 ) }
						options={ [
							{
								value: '1',
								label: __(
									'Free entry (any minute)',
									'md-codeworks-form-builder'
								),
							},
							/* translators: %d: number of minutes. */
							...TIME_STEPS.map( ( m ) => ( {
								value: String( m ),
								label: sprintf(
									__(
										'Every %d minutes',
										'md-codeworks-form-builder'
									),
									m
								),
							} ) ),
						] }
						onChange={ ( value ) =>
							onChange( { timeStep: Number( value ) } )
						}
						help={
							Number( field.timeStep ) >= 5
								? __(
										'Visitors pick from a list of time slots.',
										'md-codeworks-form-builder'
									)
								: __(
										"Visitors type a time or use the browser's picker.",
										'md-codeworks-form-builder'
									)
						}
					/>
					<div className="mdcwfb-time-preview">
						<span className="mdcwfb-control-label">
							{ __( 'Available', 'md-codeworks-form-builder' ) }
						</span>
						<span>
							{ formatTime( field.minTime || '00:00' ) } –{ ' ' }
							{ formatTime( field.maxTime || '23:59' ) }
						</span>
					</div>
				</div>
			) }

			{ activeTab === 'options' && type === 'file' && (
				<div className="mdcwfb-form-grid">
					<div className="mdcwfb-span-2">
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Allow several files',
								'md-codeworks-form-builder'
							) }
							checked={ !! field.multiple }
							onChange={ ( multiple ) =>
								onChange( { multiple } )
							}
						/>
					</div>
					{ field.multiple && (
						<TextControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							type="number"
							min={ 1 }
							max={ 20 }
							label={ __(
								'Maximum files',
								'md-codeworks-form-builder'
							) }
							value={ field.maxFiles }
							onChange={ ( value ) =>
								onChange( {
									maxFiles: Math.min(
										20,
										Math.max(
											1,
											parseInt( value, 10 ) || 1
										)
									),
								} )
							}
						/>
					) }
					<TextControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __(
							'Allowed file types',
							'md-codeworks-form-builder'
						) }
						value={ field.allowedTypes }
						onChange={ ( allowedTypes ) =>
							onChange( { allowedTypes } )
						}
						help={ __(
							'Extensions separated by commas. Only types WordPress allows are kept.',
							'md-codeworks-form-builder'
						) }
					/>
					<p className="mdcwfb-muted mdcwfb-span-2">
						<span
							className="dashicons dashicons-lock"
							aria-hidden="true"
						/>{ ' ' }
						{ __(
							'Files are stored privately and can only be downloaded by administrators from the entry screen.',
							'md-codeworks-form-builder'
						) }
					</p>
				</div>
			) }

			{ activeTab === 'options' && type === 'repeater' && (
				<SubFields field={ field } onChange={ onChange } />
			) }

			{ activeTab === 'logic' && (
				<Conditions
					field={ field }
					sources={ sources }
					onChange={ onChange }
				/>
			) }
		</div>
	);
}
