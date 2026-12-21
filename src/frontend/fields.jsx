/**
 * Field inputs of the public form: text-like inputs, choices, date, time, calendar, file and repeater.
 */
import { useMemo, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import {
	dateBlockReason,
	formatDate,
	formatTime,
	isVisible,
	parseIsoDate,
	resolveDateRule,
	timeSlots,
	toIsoDate,
} from '../shared/rules';
import { Icon } from './icons';

/**
 * Settings passed from PHP (week start and locale).
 *
 * @return {{startOfWeek: number, locale: string}} Settings.
 */
export function pageSettings() {
	const g = window.MDCWFB || window.MDCWFBAdmin || {};
	return {
		startOfWeek: Number( g.startOfWeek ) || 0,
		locale: g.locale || document.documentElement.lang || undefined,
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
export function Calendar( { field, id, value, onChange, invalid } ) {
	const { startOfWeek, locale } = pageSettings();
	const selected = parseIsoDate( value );
	const min = resolveDateRule( field.minDate );
	const initial = selected || parseIsoDate( min ) || new Date();
	const [ view, setView ] = useState( {
		y: initial.getFullYear(),
		m: initial.getMonth(),
	} );
	const [ focused, setFocused ] = useState( value || toIsoDate( initial ) );
	const gridRef = useRef( null );
	const today = toIsoDate( new Date() );

	const monthLabel = useMemo( () => {
		try {
			return new Intl.DateTimeFormat( locale, {
				month: 'long',
				year: 'numeric',
			} ).format( new Date( view.y, view.m, 1 ) );
		} catch {
			return `${ view.m + 1 }/${ view.y }`;
		}
	}, [ view, locale ] );

	const weekdays = useMemo( () => {
		const names = [];
		for ( let i = 0; i < 7; i++ ) {
			const day = ( startOfWeek + i ) % 7;
			// 2023-01-01 was a Sunday.
			const date = new Date( 2023, 0, 1 + day );
			let short;
			let long;
			try {
				short = new Intl.DateTimeFormat( locale, {
					weekday: 'short',
				} ).format( date );
				long = new Intl.DateTimeFormat( locale, {
					weekday: 'long',
				} ).format( date );
			} catch {
				short = long = String( day );
			}
			names.push( { short, long } );
		}
		return names;
	}, [ startOfWeek, locale ] );

	const cells = useMemo( () => {
		const first = new Date( view.y, view.m, 1 );
		const offset = ( first.getDay() - startOfWeek + 7 ) % 7;
		const days = new Date( view.y, view.m + 1, 0 ).getDate();
		const list = [];
		for ( let i = 0; i < offset; i++ ) {
			list.push( null );
		}
		for ( let d = 1; d <= days; d++ ) {
			list.push( toIsoDate( new Date( view.y, view.m, d ) ) );
		}
		return list;
	}, [ view, startOfWeek ] );

	const shiftMonth = ( delta ) => {
		const next = new Date( view.y, view.m + delta, 1 );
		setView( { y: next.getFullYear(), m: next.getMonth() } );
		setFocused( toIsoDate( next ) );
	};

	const moveFocus = ( iso, deltaDays ) => {
		const date = parseIsoDate( iso );
		date.setDate( date.getDate() + deltaDays );
		const next = toIsoDate( date );
		setFocused( next );
		if ( date.getMonth() !== view.m || date.getFullYear() !== view.y ) {
			setView( { y: date.getFullYear(), m: date.getMonth() } );
		}
		window.requestAnimationFrame( () => {
			gridRef.current
				?.querySelector( `[data-date="${ next }"]` )
				?.focus();
		} );
	};

	const onKeyDown = ( event, iso ) => {
		const keys = {
			ArrowLeft: -1,
			ArrowRight: 1,
			ArrowUp: -7,
			ArrowDown: 7,
		};
		if ( keys[ event.key ] !== undefined ) {
			event.preventDefault();
			moveFocus( iso, keys[ event.key ] );
		}
	};

	const prevDisabled =
		min && toIsoDate( new Date( view.y, view.m, 0 ) ) < min;
	const max = resolveDateRule( field.maxDate );
	const nextDisabled =
		max && toIsoDate( new Date( view.y, view.m + 1, 1 ) ) > max;
	const focusInMonth = cells.includes( focused )
		? focused
		: cells.find( ( c ) => c && ! dateBlockReason( field, c ) ) ||
			cells.find( Boolean );

	return (
		<div
			className={ `mdcwfb-calendar${ invalid ? ' is-invalid' : '' }` }
			id={ id }
		>
			<div className="mdcwfb-calendar__head">
				<button
					type="button"
					className="mdcwfb-calendar__nav"
					onClick={ () => shiftMonth( -1 ) }
					disabled={ !! prevDisabled }
					aria-label={ __(
						'Previous month',
						'md-codeworks-form-builder'
					) }
				>
					<Icon name="chevronLeft" />
				</button>
				<strong className="mdcwfb-calendar__month" aria-live="polite">
					{ monthLabel }
				</strong>
				<button
					type="button"
					className="mdcwfb-calendar__nav"
					onClick={ () => shiftMonth( 1 ) }
					disabled={ !! nextDisabled }
					aria-label={ __(
						'Next month',
						'md-codeworks-form-builder'
					) }
				>
					<Icon name="chevronRight" />
				</button>
			</div>
			<div
				className="mdcwfb-calendar__grid"
				role="grid"
				ref={ gridRef }
				aria-labelledby={ `${ id }-label` }
			>
				<div className="mdcwfb-calendar__row" role="row">
					{ weekdays.map( ( day ) => (
						<span
							key={ day.long }
							role="columnheader"
							className="mdcwfb-calendar__weekday"
							title={ day.long }
						>
							<abbr title={ day.long }>{ day.short }</abbr>
						</span>
					) ) }
				</div>
				<div className="mdcwfb-calendar__days" role="row">
					{ cells.map( ( iso, index ) => {
						if ( ! iso ) {
							return (
								<span
									key={ `blank-${ index }` }
									className="mdcwfb-calendar__blank"
									role="gridcell"
								/>
							);
						}
						const blocked = dateBlockReason( field, iso );
						const isSelected = iso === value;
						const classes = [
							'mdcwfb-calendar__day',
							isSelected && 'is-selected',
							iso === today && 'is-today',
							blocked && 'is-disabled',
						]
							.filter( Boolean )
							.join( ' ' );
						return (
							<span
								role="gridcell"
								key={ iso }
								aria-selected={ isSelected }
							>
								<button
									type="button"
									className={ classes }
									data-date={ iso }
									tabIndex={ iso === focusInMonth ? 0 : -1 }
									disabled={ !! blocked }
									aria-pressed={ isSelected }
									aria-label={ formatDate(
										iso,
										pageSettings().locale,
										{ dateStyle: 'full' }
									) }
									onClick={ () => onChange( iso ) }
									onFocus={ () => setFocused( iso ) }
									onKeyDown={ ( event ) =>
										onKeyDown( event, iso )
									}
								>
									{ Number( iso.slice( 8 ) ) }
								</button>
							</span>
						);
					} ) }
				</div>
			</div>
			<div className="mdcwfb-calendar__foot">
				<Icon name="calendar" />
				<span>
					{ value
						? formatDate( value, locale, { dateStyle: 'full' } )
						: __( 'No date selected', 'md-codeworks-form-builder' ) }
				</span>
				{ value && ! field.required && (
					<button
						type="button"
						className="mdcwfb-link"
						onClick={ () => onChange( '' ) }
					>
						{ __( 'Clear', 'md-codeworks-form-builder' ) }
					</button>
				) }
			</div>
		</div>
	);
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
function FileInput( { field, id, value, onChange, aria } ) {
	const files = Array.isArray( value ) ? value : [];
	const [ over, setOver ] = useState( false );
	const inputRef = useRef( null );
	const max = field.multiple
		? Math.max( 1, Number( field.maxFiles ) || 1 )
		: 1;
	const types = String( field.allowedTypes || '' )
		.split( ',' )
		.map( ( t ) => t.trim() )
		.filter( Boolean );

	const add = ( list ) => {
		const allowed = Array.from( list || [] ).filter( ( file ) => {
			const ext = file.name.split( '.' ).pop().toLowerCase();
			return ! types.length || types.includes( ext );
		} );
		onChange(
			( field.multiple ? [ ...files, ...allowed ] : allowed ).slice(
				0,
				max
			)
		);
	};

	return (
		<div className="mdcwfb-files">
			<label
				htmlFor={ id }
				className={ `mdcwfb-dropzone${ over ? ' is-over' : '' }` }
				onDragOver={ ( e ) => {
					e.preventDefault();
					setOver( true );
				} }
				onDragLeave={ () => setOver( false ) }
				onDrop={ ( e ) => {
					e.preventDefault();
					setOver( false );
					add( e.dataTransfer.files );
				} }
			>
				<span className="mdcwfb-dropzone__icon">
					<Icon name="upload" />
				</span>
				<span className="mdcwfb-dropzone__text">
					<strong>
						{ __( 'Choose a file', 'md-codeworks-form-builder' ) }
					</strong>{ ' ' }
					{ __( 'or drag it here', 'md-codeworks-form-builder' ) }
				</span>
				<span className="mdcwfb-dropzone__hint">
					{ types.length ? types.join( ', ' ).toUpperCase() : '' }
					{ types.length && max > 1 ? ' · ' : '' }
					{ /* translators: %d: maximum number of files. */ }
					{ max > 1
						? sprintf(
								_n(
									'up to %d file',
									'up to %d files',
									max,
									'md-codeworks-form-builder'
								),
								max
							)
						: '' }
				</span>
				<input
					ref={ inputRef }
					id={ id }
					type="file"
					className="mdcwfb-sr-only"
					multiple={ max > 1 }
					accept={ types.map( ( t ) => `.${ t }` ).join( ',' ) }
					onChange={ ( e ) => {
						add( e.target.files );
						e.target.value = '';
					} }
					{ ...aria }
				/>
			</label>
			{ files.length > 0 && (
				<ul className="mdcwfb-file-list">
					{ files.map( ( file, index ) => (
						<li key={ `${ file.name }-${ index }` }>
							<Icon name="file" />
							<span className="mdcwfb-file-list__name">
								{ file.name }
							</span>
							<span className="mdcwfb-file-list__size">
								{ Math.max(
									1,
									Math.round( file.size / 1024 )
								) }{ ' ' }
								KB
							</span>
							<button
								type="button"
								className="mdcwfb-icon-button"
								onClick={ () =>
									onChange(
										files.filter( ( _, i ) => i !== index )
									)
								}
								/* translators: %s: file name. */
								aria-label={ sprintf(
									__(
										'Remove %s',
										'md-codeworks-form-builder'
									),
									file.name
								) }
							>
								<Icon name="close" />
							</button>
						</li>
					) ) }
				</ul>
			) }
		</div>
	);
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
export function Input( { field, id, value, onChange, invalid, describe } ) {
	const aria = {
		'aria-invalid': invalid || undefined,
		'aria-describedby': describe || undefined,
		'aria-required': field.required || undefined,
	};
	const common = {
		id,
		name: field.name,
		className: 'mdcwfb-input',
		placeholder: field.placeholder || undefined,
		value: value ?? '',
		onChange: ( e ) => onChange( e.target.value ),
		...aria,
	};
	const options = ( field.options || [] ).filter( Boolean );

	switch ( field.type ) {
		case 'textarea':
			return <textarea { ...common } rows={ 5 } />;

		case 'select':
			return (
				<div className="mdcwfb-select">
					<select { ...common } placeholder={ undefined }>
						<option value="">
							{ field.placeholder ||
								__(
									'Select an option',
									'md-codeworks-form-builder'
								) }
						</option>
						{ options.map( ( option ) => (
							<option key={ option } value={ option }>
								{ option }
							</option>
						) ) }
					</select>
					<Icon name="chevronDown" />
				</div>
			);

		case 'radio':
		case 'checkbox': {
			const isCheckbox = field.type === 'checkbox';
			const current = isCheckbox
				? Array.isArray( value )
					? value
					: []
				: value;
			return (
				<div
					className="mdcwfb-choices"
					role={ isCheckbox ? 'group' : 'radiogroup' }
					aria-labelledby={ `${ id }-label` }
					{ ...aria }
				>
					{ options.map( ( option, index ) => {
						const checked = isCheckbox
							? current.includes( option )
							: current === option;
						return (
							<label
								key={ option }
								className={ `mdcwfb-choice${ checked ? ' is-checked' : '' }` }
								htmlFor={ `${ id }-${ index }` }
							>
								<input
									id={ `${ id }-${ index }` }
									type={ field.type }
									name={
										isCheckbox
											? `${ field.name }[]`
											: field.name
									}
									value={ option }
									checked={ checked }
									onChange={ ( e ) => {
										if ( ! isCheckbox ) {
											onChange( option );
											return;
										}
										onChange(
											e.target.checked
												? [ ...current, option ]
												: current.filter(
														( item ) =>
															item !== option
													)
										);
									} }
								/>
								<span
									className={ `mdcwfb-choice__mark mdcwfb-choice__mark--${ field.type }` }
									aria-hidden="true"
								/>
								<span className="mdcwfb-choice__label">
									{ option }
								</span>
							</label>
						);
					} ) }
				</div>
			);
		}

		case 'date':
			return (
				<div className="mdcwfb-affix">
					<input
						{ ...common }
						type="date"
						min={ resolveDateRule( field.minDate ) || undefined }
						max={ resolveDateRule( field.maxDate ) || undefined }
					/>
					<Icon name="calendar" />
				</div>
			);

		case 'time': {
			const step = Math.max( 1, Number( field.timeStep ) || 15 );
			if ( step >= 5 ) {
				const { locale } = pageSettings();
				return (
					<div className="mdcwfb-select mdcwfb-affix">
						<select { ...common } placeholder={ undefined }>
							<option value="">
								{ field.placeholder ||
									__(
										'Select a time',
										'md-codeworks-form-builder'
									) }
							</option>
							{ timeSlots( field ).map( ( slot ) => (
								<option key={ slot } value={ slot }>
									{ formatTime( slot, locale ) }
								</option>
							) ) }
						</select>
						<Icon name="clock" />
					</div>
				);
			}
			return (
				<div className="mdcwfb-affix">
					<input
						{ ...common }
						type="time"
						step={ step * 60 }
						min={ field.minTime || undefined }
						max={ field.maxTime || undefined }
					/>
					<Icon name="clock" />
				</div>
			);
		}

		case 'calendar':
			return (
				<Calendar
					field={ field }
					id={ id }
					value={ value }
					onChange={ onChange }
					invalid={ invalid }
				/>
			);

		case 'file':
			return (
				<FileInput
					field={ field }
					id={ id }
					value={ value }
					onChange={ onChange }
					aria={ aria }
				/>
			);

		case 'number':
			return <input { ...common } type="number" inputMode="decimal" />;

		case 'email':
			return <input { ...common } type="email" autoComplete="email" />;

		case 'tel':
			return <input { ...common } type="tel" autoComplete="tel" />;

		default:
			return <input { ...common } type="text" />;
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
function Repeater( { field, id, value, values, onChange } ) {
	const rows = Array.isArray( value ) && value.length ? value : [ {} ];
	const update = ( index, name, next ) => {
		const copy = rows.map( ( row ) => ( { ...row } ) );
		copy[ index ][ name ] = next;
		onChange( copy );
	};
	return (
		<div className="mdcwfb-repeater">
			{ rows.map( ( row, index ) => (
				<div className="mdcwfb-repeater__row" key={ index }>
					<div className="mdcwfb-repeater__head">
						{ /* translators: %d: row number. */ }
						<span className="mdcwfb-repeater__badge">
							{ sprintf(
								__( '#%d', 'md-codeworks-form-builder' ),
								index + 1
							) }
						</span>
						{ rows.length > 1 && (
							<button
								type="button"
								className="mdcwfb-icon-button"
								onClick={ () =>
									onChange(
										rows.filter( ( _, i ) => i !== index )
									)
								}
								/* translators: %d: row number. */
								aria-label={ sprintf(
									__(
										'Remove row %d',
										'md-codeworks-form-builder'
									),
									index + 1
								) }
							>
								<Icon name="trash" />
							</button>
						) }
					</div>
					<div className="mdcwfb-grid">
						{ ( field.subFields || [] ).map( ( sub ) =>
							isVisible( sub, { ...values, ...row } ) ? (
								<FieldShell
									key={ sub.id }
									field={ sub }
									id={ `${ id }-${ index }-${ sub.name }` }
									value={ row[ sub.name ] }
									onChange={ ( next ) =>
										update( index, sub.name, next )
									}
								/>
							) : null
						) }
					</div>
				</div>
			) ) }
			<button
				type="button"
				className="mdcwfb-button mdcwfb-button--ghost"
				onClick={ () => onChange( [ ...rows, {} ] ) }
			>
				<Icon name="plus" />
				{ __( 'Add another', 'md-codeworks-form-builder' ) }
			</button>
		</div>
	);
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
export function FieldShell( {
	field,
	id,
	value,
	error,
	values = {},
	onChange,
} ) {
	const helpId = field.description ? `${ id }-help` : '';
	const errorId = error ? `${ id }-error` : '';
	const grouped = [ 'radio', 'checkbox', 'calendar', 'repeater' ].includes(
		field.type
	);
	const labelText = (
		<>
			{ field.label }
			{ field.required && (
				<span className="mdcwfb-required" aria-hidden="true">
					*
				</span>
			) }
		</>
	);
	const width =
		field.width === 'half' &&
		! [ 'calendar', 'repeater' ].includes( field.type )
			? 'half'
			: 'full';

	return (
		<div
			className={ `mdcwfb-field mdcwfb-field--${ field.type } mdcwfb-field--${ width }${ error ? ' has-error' : '' }` }
			data-field={ field.name }
		>
			{ grouped ? (
				<span
					id={ `${ id }-label` }
					className={ `mdcwfb-label${ field.hideLabel ? ' mdcwfb-sr-only' : '' }` }
				>
					{ labelText }
				</span>
			) : (
				<label
					id={ `${ id }-label` }
					htmlFor={ id }
					className={ `mdcwfb-label${ field.hideLabel ? ' mdcwfb-sr-only' : '' }` }
				>
					{ labelText }
				</label>
			) }
			{ field.description && (
				<p id={ helpId } className="mdcwfb-help">
					{ field.description }
				</p>
			) }
			{ field.type === 'repeater' ? (
				<Repeater
					field={ field }
					id={ id }
					value={ value }
					values={ values }
					onChange={ onChange }
				/>
			) : (
				<Input
					field={ field }
					id={ id }
					value={ value }
					onChange={ onChange }
					invalid={ !! error }
					describe={ [ helpId, errorId ]
						.filter( Boolean )
						.join( ' ' ) }
				/>
			) }
			{ error && (
				<p id={ errorId } className="mdcwfb-error" role="alert">
					<Icon name="alert" />
					{ error }
				</p>
			) }
		</div>
	);
}
