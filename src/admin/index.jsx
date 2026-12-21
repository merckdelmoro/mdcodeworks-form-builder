/**
 * Form builder (MD Forms › Edit Form). Edits the form configuration and keeps it in a hidden input,
 * which WordPress saves with the post (CPT::save() sanitizes it).
 *
 * Tabs: Build (steps and fields), Settings (email, messages, spam protection), Preview.
 */
import {
	Button,
	Notice,
	TextControl,
	TextareaControl,
	ToggleControl,
} from '@wordpress/components';
import {
	createRoot,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { FormView } from '../frontend/form';
import { FieldEditor, Segmented } from './field-editor';
import {
	FIELD_TYPES,
	GROUPS,
	TYPE_ICONS,
	allNames,
	conditionSources,
	createField,
	move,
	uid,
	uniqueName,
} from './model';
import './style.scss';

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
function FieldCard( {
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
	dragHandlers,
} ) {
	const names = allNames( steps ).filter(
		( n, i, list ) => n !== field.name || list.indexOf( n ) !== i
	);
	const [ canDrag, setCanDrag ] = useState( false );
	const classes = [
		'mdcwfb-field-card',
		open && 'is-open',
		dragState.dragging === field.id && 'is-dragging',
		dragState.over === field.id && 'is-drop-target',
	]
		.filter( Boolean )
		.join( ' ' );

	return (
		<div
			className={ classes }
			draggable={ canDrag }
			{ ...dragHandlers }
			onDragEnd={ ( e ) => {
				setCanDrag( false );
				dragHandlers.onDragEnd( e );
			} }
		>
			<div className="mdcwfb-field-card__head">
				<span
					className="mdcwfb-drag"
					title={ __(
						'Drag to reorder',
						'md-codeworks-form-builder'
					) }
					aria-hidden="true"
					onMouseDown={ () => setCanDrag( true ) }
					onMouseUp={ () => setCanDrag( false ) }
				>
					<span className="dashicons dashicons-move" />
				</span>
				<span className="mdcwfb-type-icon" aria-hidden="true">
					<span
						className={ `dashicons dashicons-${ TYPE_ICONS[ field.type ] || 'admin-generic' }` }
					/>
				</span>
				<button
					type="button"
					className="mdcwfb-field-card__summary"
					aria-expanded={ open }
					onClick={ onToggle }
				>
					<span className="mdcwfb-field-card__label">
						{ field.label ||
							__( '(no label)', 'md-codeworks-form-builder' ) }
						{ field.required && (
							<span
								className="mdcwfb-required"
								title={ __(
									'Required',
									'md-codeworks-form-builder'
								) }
							>
								*
							</span>
						) }
					</span>
					<span className="mdcwfb-field-card__meta">
						<span className="mdcwfb-type-chip">
							{ FIELD_TYPES[ field.type ]?.label || field.type }
						</span>
						<code>{ field.name }</code>
						{ field.width === 'half' && (
							<span className="mdcwfb-badge">
								{ __(
									'Half width',
									'md-codeworks-form-builder'
								) }
							</span>
						) }
						{ field.conditions?.length > 0 && (
							<span className="mdcwfb-badge mdcwfb-badge--logic">
								<span
									className="dashicons dashicons-randomize"
									aria-hidden="true"
								/>
								{ __(
									'Conditional',
									'md-codeworks-form-builder'
								) }
							</span>
						) }
					</span>
				</button>
				<div className="mdcwfb-field-card__actions">
					<Button
						size="small"
						icon="arrow-up-alt2"
						label={ __( 'Move up', 'md-codeworks-form-builder' ) }
						disabled={ index === 0 }
						onClick={ () => onMove( -1 ) }
					/>
					<Button
						size="small"
						icon="arrow-down-alt2"
						label={ __( 'Move down', 'md-codeworks-form-builder' ) }
						disabled={ index === count - 1 }
						onClick={ () => onMove( 1 ) }
					/>
					<Button
						size="small"
						icon="admin-page"
						label={ __( 'Duplicate', 'md-codeworks-form-builder' ) }
						onClick={ onDuplicate }
					/>
					<Button
						size="small"
						icon="trash"
						isDestructive
						label={ __( 'Delete', 'md-codeworks-form-builder' ) }
						onClick={ onDelete }
					/>
				</div>
			</div>
			{ open && (
				<div className="mdcwfb-field-card__body">
					<FieldEditor
						field={ field }
						siblingNames={ names }
						sources={ conditionSources( steps, field.id ) }
						onChange={ onChange }
					/>
				</div>
			) }
		</div>
	);
}

/**
 * Build tab.
 *
 * @param {Object} props           Props.
 * @param          props.config
 * @param          props.setConfig
 */
function BuildTab( { config, setConfig } ) {
	const steps = config.steps;
	const [ stepId, setStepId ] = useState( steps[ 0 ]?.id );
	const [ openId, setOpenId ] = useState( '' );
	const [ drag, setDrag ] = useState( { dragging: '', over: '' } );
	const step = steps.find( ( s ) => s.id === stepId ) || steps[ 0 ];
	const stepIndex = steps.indexOf( step );

	const setSteps = ( next ) =>
		setConfig( ( prev ) => ( {
			...prev,
			steps: typeof next === 'function' ? next( prev.steps ) : next,
		} ) );
	const updateStep = ( patch ) =>
		setSteps( ( list ) =>
			list.map( ( s ) => ( s.id === step.id ? { ...s, ...patch } : s ) )
		);
	const setFields = ( fn ) =>
		setSteps( ( list ) =>
			list.map( ( s ) =>
				s.id === step.id ? { ...s, fields: fn( s.fields ) } : s
			)
		);

	const addField = ( type ) => {
		const field = createField( type, allNames( steps ) );
		const openIndex = step.fields.findIndex( ( f ) => f.id === openId );
		setFields( ( fields ) => {
			const next = [ ...fields ];
			next.splice(
				openIndex >= 0 ? openIndex + 1 : next.length,
				0,
				field
			);
			return next;
		} );
		setOpenId( field.id );
		window.requestAnimationFrame( () =>
			document
				.querySelector( '.mdcwfb-field-card.is-open' )
				?.scrollIntoView( { behavior: 'smooth', block: 'nearest' } )
		);
	};

	const addStep = () => {
		/* translators: %d: step number. */
		const next = {
			id: uid( 'step' ),
			title: sprintf(
				__( 'Step %d', 'md-codeworks-form-builder' ),
				steps.length + 1
			),
			fields: [],
		};
		setSteps( [ ...steps, next ] );
		setStepId( next.id );
	};

	const deleteStep = () => {
		if ( steps.length <= 1 ) {
			return;
		}

		if (
			step.fields.length &&
			! window.confirm(
				__(
					'Delete this step and its fields?',
					'md-codeworks-form-builder'
				)
			)
		) {
			return;
		}
		const next = steps.filter( ( s ) => s.id !== step.id );
		setSteps( next );
		setStepId( next[ Math.max( 0, stepIndex - 1 ) ].id );
	};

	const dragHandlers = ( field ) => ( {
		// Cards are draggable only while the handle is held, so text in their inputs stays selectable.
		onDragStart: ( e ) => {
			e.dataTransfer.effectAllowed = 'move';
			e.dataTransfer.setData( 'text/plain', field.id );
			setDrag( { dragging: field.id, over: '' } );
		},
		onDragOver: ( e ) => {
			e.preventDefault();
			if (
				drag.over !== field.id &&
				drag.dragging &&
				drag.dragging !== field.id
			) {
				setDrag( ( d ) => ( { ...d, over: field.id } ) );
			}
		},
		onDrop: ( e ) => {
			e.preventDefault();
			const from = step.fields.findIndex(
				( f ) => f.id === e.dataTransfer.getData( 'text/plain' )
			);
			const to = step.fields.findIndex( ( f ) => f.id === field.id );
			if ( from >= 0 && to >= 0 && from !== to ) {
				setFields( ( fields ) => move( fields, from, to ) );
			}
			setDrag( { dragging: '', over: '' } );
		},
		onDragEnd: () => setDrag( { dragging: '', over: '' } ),
	} );

	return (
		<div className="mdcwfb-build">
			<aside
				className="mdcwfb-palette"
				aria-label={ __( 'Add a field', 'md-codeworks-form-builder' ) }
			>
				<h3 className="mdcwfb-panel-title">
					{ __( 'Add a field', 'md-codeworks-form-builder' ) }
				</h3>
				{ GROUPS.map( ( group ) => {
					const types = Object.entries( FIELD_TYPES ).filter(
						( [ , t ] ) => t.group === group.id
					);
					return types.length ? (
						<div className="mdcwfb-palette__group" key={ group.id }>
							<span className="mdcwfb-palette__group-label">
								{ group.label }
							</span>
							<div className="mdcwfb-palette__items">
								{ types.map( ( [ type, t ] ) => (
									<button
										type="button"
										key={ type }
										className="mdcwfb-palette__item"
										onClick={ () => addField( type ) }
									>
										<span
											className={ `dashicons dashicons-${ TYPE_ICONS[ type ] || 'admin-generic' }` }
											aria-hidden="true"
										/>
										<span>{ t.label }</span>
									</button>
								) ) }
							</div>
						</div>
					) : null;
				} ) }
			</aside>

			<section className="mdcwfb-canvas">
				<div
					className="mdcwfb-step-tabs"
					role="tablist"
					aria-label={ __( 'Steps', 'md-codeworks-form-builder' ) }
				>
					{ steps.map( ( s, i ) => (
						<button
							type="button"
							role="tab"
							key={ s.id }
							aria-selected={ s.id === step.id }
							className={ `mdcwfb-step-tab${ s.id === step.id ? ' is-active' : '' }` }
							onClick={ () => setStepId( s.id ) }
						>
							<span className="mdcwfb-step-tab__num">
								{ i + 1 }
							</span>
							<span className="mdcwfb-step-tab__title">
								{ s.title ||
									__(
										'Untitled step',
										'md-codeworks-form-builder'
									) }
							</span>
							<span className="mdcwfb-step-tab__count">
								{ s.fields.length }
							</span>
						</button>
					) ) }
					<Button
						variant="tertiary"
						icon="plus-alt2"
						onClick={ addStep }
					>
						{ __( 'Add step', 'md-codeworks-form-builder' ) }
					</Button>
				</div>

				<div className="mdcwfb-step-head">
					<TextControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						className="mdcwfb-step-title"
						label={ __( 'Step title', 'md-codeworks-form-builder' ) }
						value={ step.title }
						onChange={ ( title ) => updateStep( { title } ) }
						help={
							steps.length === 1
								? __(
										'Add a second step to turn this into a multi-step form.',
										'md-codeworks-form-builder'
									)
								: undefined
						}
					/>
					<div className="mdcwfb-step-head__actions">
						<Button
							size="small"
							icon="arrow-left-alt2"
							label={ __(
								'Move step left',
								'md-codeworks-form-builder'
							) }
							disabled={ stepIndex === 0 }
							onClick={ () =>
								setSteps(
									move( steps, stepIndex, stepIndex - 1 )
								)
							}
						/>
						<Button
							size="small"
							icon="arrow-right-alt2"
							label={ __(
								'Move step right',
								'md-codeworks-form-builder'
							) }
							disabled={ stepIndex === steps.length - 1 }
							onClick={ () =>
								setSteps(
									move( steps, stepIndex, stepIndex + 1 )
								)
							}
						/>
						<Button
							size="small"
							icon="trash"
							isDestructive
							label={ __(
								'Delete step',
								'md-codeworks-form-builder'
							) }
							disabled={ steps.length <= 1 }
							onClick={ deleteStep }
						/>
					</div>
				</div>

				<div className="mdcwfb-field-list">
					{ step.fields.map( ( field, index ) => (
						<FieldCard
							key={ field.id }
							field={ field }
							index={ index }
							count={ step.fields.length }
							open={ openId === field.id }
							steps={ steps }
							dragState={ drag }
							dragHandlers={ dragHandlers( field ) }
							onToggle={ () =>
								setOpenId( openId === field.id ? '' : field.id )
							}
							onChange={ ( patch ) =>
								setFields( ( fields ) =>
									fields.map( ( f ) =>
										f.id === field.id
											? { ...f, ...patch }
											: f
									)
								)
							}
							onMove={ ( delta ) =>
								setFields( ( fields ) =>
									move( fields, index, index + delta )
								)
							}
							onDuplicate={ () => {
								const copy = {
									...JSON.parse( JSON.stringify( field ) ),
									id: uid( 'field' ),
								};
								copy.name = uniqueName(
									`${ field.name }_copy`,
									allNames( steps )
								);
								/* translators: %s: field label. */
								copy.label = sprintf(
									__(
										'%s (copy)',
										'md-codeworks-form-builder'
									),
									field.label
								);
								setFields( ( fields ) => {
									const next = [ ...fields ];
									next.splice( index + 1, 0, copy );
									return next;
								} );
								setOpenId( copy.id );
							} }
							onDelete={ () => {
								setFields( ( fields ) =>
									fields.filter( ( f ) => f.id !== field.id )
								);
								if ( openId === field.id ) {
									setOpenId( '' );
								}
							} }
						/>
					) ) }
					{ ! step.fields.length && (
						<div className="mdcwfb-empty">
							<span
								className="dashicons dashicons-welcome-add-page"
								aria-hidden="true"
							/>
							<strong>
								{ __(
									'This step has no fields yet',
									'md-codeworks-form-builder'
								) }
							</strong>
							<span>
								{ __(
									'Pick a field type on the left to add it here.',
									'md-codeworks-form-builder'
								) }
							</span>
						</div>
					) }
				</div>
			</section>
		</div>
	);
}

/**
 * Settings tab.
 *
 * @param {Object} props           Props.
 * @param          props.config
 * @param          props.setConfig
 */
function SettingsTab( { config, setConfig } ) {
	const s = config.settings;
	const set = ( key ) => ( value ) =>
		setConfig( ( prev ) => ( {
			...prev,
			settings: { ...prev.settings, [ key ]: value },
		} ) );
	const { recaptchaReady = false, settingsUrl = '' } =
		window.MDCWFBAdmin || {};

	return (
		<div className="mdcwfb-settings-grid">
			<section className="mdcwfb-panel">
				<header className="mdcwfb-panel__head">
					<span
						className="dashicons dashicons-email-alt"
						aria-hidden="true"
					/>
					<div>
						<h3>
							{ __(
								'Email notification',
								'md-codeworks-form-builder'
							) }
						</h3>
						<p>
							{ __(
								'Every entry is saved under Entries. You can also get it by email.',
								'md-codeworks-form-builder'
							) }
						</p>
					</div>
				</header>
				<ToggleControl
					__nextHasNoMarginBottom
					label={ __(
						'Send an email for each entry',
						'md-codeworks-form-builder'
					) }
					checked={ !! s.sendEmail }
					onChange={ set( 'sendEmail' ) }
				/>
				{ s.sendEmail && (
					<>
						<TextControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __(
								'Send to',
								'md-codeworks-form-builder'
							) }
							value={ s.emailTo }
							onChange={ set( 'emailTo' ) }
							help={ __(
								'Separate several addresses with commas.',
								'md-codeworks-form-builder'
							) }
						/>
						<TextControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __(
								'Subject',
								'md-codeworks-form-builder'
							) }
							value={ s.emailSubject }
							onChange={ set( 'emailSubject' ) }
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Attach uploaded files',
								'md-codeworks-form-builder'
							) }
							checked={ !! s.attachUploads }
							onChange={ set( 'attachUploads' ) }
						/>
					</>
				) }
			</section>

			<section className="mdcwfb-panel">
				<header className="mdcwfb-panel__head">
					<span
						className="dashicons dashicons-format-chat"
						aria-hidden="true"
					/>
					<div>
						<h3>
							{ __( 'Messages', 'md-codeworks-form-builder' ) }
						</h3>
						<p>
							{ __(
								'What visitors see on the button and after they send the form.',
								'md-codeworks-form-builder'
							) }
						</p>
					</div>
				</header>
				<TextControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __(
						'Submit button text',
						'md-codeworks-form-builder'
					) }
					value={ s.submitText }
					placeholder={ __( 'Submit', 'md-codeworks-form-builder' ) }
					onChange={ set( 'submitText' ) }
				/>
				<TextareaControl
					__nextHasNoMarginBottom
					label={ __(
						'Success message',
						'md-codeworks-form-builder'
					) }
					rows={ 3 }
					value={ s.successMessage }
					onChange={ set( 'successMessage' ) }
				/>
			</section>

			<section className="mdcwfb-panel">
				<header className="mdcwfb-panel__head">
					<span
						className="dashicons dashicons-shield"
						aria-hidden="true"
					/>
					<div>
						<h3>
							{ __(
								'Spam protection',
								'md-codeworks-form-builder'
							) }
						</h3>
						<p>
							{ __(
								'A hidden honeypot field is always on. Turn on Google reCAPTCHA v2 ("I\'m not a robot") for more protection.',
								'md-codeworks-form-builder'
							) }
						</p>
					</div>
				</header>
				<ToggleControl
					__nextHasNoMarginBottom
					label={ __(
						'Use Google reCAPTCHA v2',
						'md-codeworks-form-builder'
					) }
					checked={ !! s.enableRecaptcha }
					onChange={ set( 'enableRecaptcha' ) }
				/>
				{ s.enableRecaptcha && (
					<Notice
						status={ recaptchaReady ? 'info' : 'warning' }
						isDismissible={ false }
					>
						{ recaptchaReady
							? __(
									'This form uses the reCAPTCHA keys saved in MD Forms › Settings.',
									'md-codeworks-form-builder'
								)
							: __(
									'Add your reCAPTCHA v2 site key and secret key in MD Forms › Settings. Until then, reCAPTCHA stays off.',
									'md-codeworks-form-builder'
								) }{ ' ' }
						<a href={ settingsUrl }>
							{ __(
								'Open settings',
								'md-codeworks-form-builder'
							) }
						</a>
					</Notice>
				) }
			</section>
		</div>
	);
}

/**
 * Preview tab: the real public form, without sending.
 *
 * @param {Object} props        Props.
 * @param          props.config
 */
function PreviewTab( { config } ) {
	const [ device, setDevice ] = useState( 'desktop' );
	const title =
		document.getElementById( 'title' )?.value ||
		__( 'Form preview', 'md-codeworks-form-builder' );
	const data = useMemo(
		() => ( {
			formId: 0,
			displayMode: 'inline',
			title,
			showTitle: true,
			formConfig: config,
		} ),
		[ config, title ]
	);
	return (
		<div className="mdcwfb-preview">
			<div className="mdcwfb-preview__bar">
				<Segmented
					value={ device }
					options={ [
						{
							value: 'desktop',
							label: __( 'Desktop', 'md-codeworks-form-builder' ),
						},
						{
							value: 'mobile',
							label: __( 'Mobile', 'md-codeworks-form-builder' ),
						},
					] }
					onChange={ setDevice }
				/>
				<span className="mdcwfb-muted">
					{ __(
						'Try the form here. Nothing is sent.',
						'md-codeworks-form-builder'
					) }
				</span>
			</div>
			<div className={ `mdcwfb-preview__stage is-${ device }` }>
				<div className="mdcwfb-root">
					<div className="mdcwfb-card">
						<FormView
							key={ JSON.stringify( config ) }
							data={ data }
							preview
						/>
					</div>
				</div>
			</div>
		</div>
	);
}

/**
 * Builder app.
 *
 * @param {Object} props         Props.
 * @param {Object} props.initial Saved configuration.
 */
function App( { initial } ) {
	const [ config, setConfig ] = useState( initial );
	const [ tab, setTab ] = useState( 'build' );
	const [ dirty, setDirty ] = useState( false );
	const first = useRef( true );

	useEffect( () => {
		const input = document.getElementById( 'mdcwfb-config-input' );
		if ( input ) {
			input.value = JSON.stringify( config );
		}
		if ( first.current ) {
			first.current = false;
			return;
		}
		setDirty( true );
	}, [ config ] );

	// Warn before leaving with unsaved changes (not when the post form itself is submitted).
	useEffect( () => {
		const form = document.getElementById( 'post' );
		let submitting = false;
		const onSubmit = () => {
			submitting = true;
		};
		const onLeave = ( event ) => {
			if ( dirty && ! submitting ) {
				event.preventDefault();
				event.returnValue = '';
			}
		};
		form?.addEventListener( 'submit', onSubmit );
		window.addEventListener( 'beforeunload', onLeave );
		return () => {
			form?.removeEventListener( 'submit', onSubmit );
			window.removeEventListener( 'beforeunload', onLeave );
		};
	}, [ dirty ] );

	const fieldCount = config.steps.reduce(
		( n, s ) => n + s.fields.length,
		0
	);
	const tabs = [
		{
			id: 'build',
			label: __( 'Build', 'md-codeworks-form-builder' ),
			icon: 'layout',
		},
		{
			id: 'settings',
			label: __( 'Settings', 'md-codeworks-form-builder' ),
			icon: 'admin-generic',
		},
		{
			id: 'preview',
			label: __( 'Preview', 'md-codeworks-form-builder' ),
			icon: 'visibility',
		},
	];

	return (
		<div className="mdcwfb-builder">
			<header className="mdcwfb-builder__bar">
				<div className="mdcwfb-tabs" role="tablist">
					{ tabs.map( ( t ) => (
						<button
							type="button"
							role="tab"
							key={ t.id }
							aria-selected={ tab === t.id }
							className={ tab === t.id ? 'is-active' : '' }
							onClick={ () => setTab( t.id ) }
						>
							<span
								className={ `dashicons dashicons-${ t.icon }` }
								aria-hidden="true"
							/>
							{ t.label }
						</button>
					) ) }
				</div>
				<div className="mdcwfb-builder__status">
					<span>
						{ /* translators: %d: number of fields. */ }
						{ sprintf(
							_n(
								'%d field',
								'%d fields',
								fieldCount,
								'md-codeworks-form-builder'
							),
							fieldCount
						) }
						{ ' · ' }
						{ /* translators: %d: number of steps. */ }
						{ sprintf(
							_n(
								'%d step',
								'%d steps',
								config.steps.length,
								'md-codeworks-form-builder'
							),
							config.steps.length
						) }
					</span>
					{ dirty && (
						<span className="mdcwfb-unsaved">
							<span
								className="mdcwfb-unsaved__dot"
								aria-hidden="true"
							/>
							{ __(
								'Unsaved changes: click Publish or Update to save',
								'md-codeworks-form-builder'
							) }
						</span>
					) }
				</div>
			</header>
			<div className="mdcwfb-builder__body">
				{ tab === 'build' && (
					<BuildTab config={ config } setConfig={ setConfig } />
				) }
				{ tab === 'settings' && (
					<SettingsTab config={ config } setConfig={ setConfig } />
				) }
				{ tab === 'preview' && <PreviewTab config={ config } /> }
			</div>
		</div>
	);
}

/**
 * Fills in keys missing from older configurations.
 *
 * @param {Object} raw Saved configuration.
 * @return {Object} Configuration.
 */
function normalize( raw ) {
	const config = raw && typeof raw === 'object' ? raw : {};
	const fill = ( field ) => ( {
		...createField( field.type || 'text' ),
		...field,
		subFields: ( field.subFields || [] ).map( fill ),
	} );
	return {
		settings: { sendEmail: true, ...( config.settings || {} ) },
		steps: ( config.steps?.length
			? config.steps
			: [
					{
						id: 'step_1',
						title: __( 'Step 1', 'md-codeworks-form-builder' ),
						fields: [],
					},
				]
		).map( ( step ) => ( {
			...step,
			fields: ( step.fields || [] ).map( fill ),
		} ) ),
	};
}

const mountNode = document.getElementById( 'mdcwfb-admin-root' );
if ( mountNode ) {
	let initial = {};
	try {
		initial = JSON.parse( mountNode.dataset.config || '{}' );
	} catch {}
	createRoot( mountNode ).render( <App initial={ normalize( initial ) } /> );
}
