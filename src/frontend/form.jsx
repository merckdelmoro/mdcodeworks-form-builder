/**
 * The public form: steps, validation, reCAPTCHA, submission and the popup mode.
 * FormView is also used by the builder's Preview tab (with preview = true, nothing is sent).
 */
import {
	createPortal,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { validateField, visibleSteps } from '../shared/rules';
import { FieldShell, pageSettings } from './fields';
import { Icon } from './icons';

let instance = 0;

/**
 * Google reCAPTCHA v2 checkbox. The Google script is loaded only when a form that uses it is shown.
 *
 * @param {Object}   props         Props.
 * @param {string}   props.siteKey Site key.
 * @param {Function} props.onToken Token callback.
 */
function Recaptcha( { siteKey, onToken } ) {
	const ref = useRef( null );
	const widget = useRef( null );

	useEffect( () => {
		let timer;
		const render = () => {
			if (
				! window.grecaptcha?.render ||
				! ref.current ||
				widget.current !== null
			) {
				return widget.current !== null;
			}
			widget.current = window.grecaptcha.render( ref.current, {
				sitekey: siteKey,
				callback: onToken,
				'expired-callback': () => onToken( '' ),
				'error-callback': () => onToken( '' ),
			} );
			return true;
		};
		if ( ! document.getElementById( 'mdcwfb-recaptcha-api' ) ) {
			const script = document.createElement( 'script' );
			script.id = 'mdcwfb-recaptcha-api';
			script.src =
				'https://www.google.com/recaptcha/api.js?render=explicit';
			script.async = true;
			script.defer = true;
			document.head.appendChild( script );
		}
		if ( ! render() ) {
			timer = window.setInterval(
				() => render() && window.clearInterval( timer ),
				250
			);
		}
		return () => window.clearInterval( timer );
	}, [ siteKey, onToken ] );

	return <div className="mdcwfb-recaptcha" ref={ ref } />;
}

/**
 * Step indicator.
 *
 * @param {Object} props       Props.
 * @param {Array}  props.steps Visible steps.
 * @param {number} props.index Current index.
 */
function Progress( { steps, index } ) {
	return (
		<div className="mdcwfb-progress">
			<ol className="mdcwfb-steps">
				{ steps.map( ( step, i ) => {
					const state =
						i < index ? 'is-done' : i === index ? 'is-current' : '';
					return (
						<li
							key={ step.id }
							className={ `mdcwfb-steps__item ${ state }` }
							aria-current={ i === index ? 'step' : undefined }
						>
							<span className="mdcwfb-steps__dot">
								{ i < index ? <Icon name="check" /> : i + 1 }
							</span>
							<span className="mdcwfb-steps__label">
								{ step.title }
							</span>
						</li>
					);
				} ) }
			</ol>
			<div className="mdcwfb-progress__bar" aria-hidden="true">
				<span
					style={ {
						width: `${ ( ( index + 1 ) / steps.length ) * 100 }%`,
					} }
				/>
			</div>
			<p className="mdcwfb-sr-only" aria-live="polite">
				{ /* translators: 1: current step number, 2: number of steps, 3: step title. */ }
				{ sprintf(
					__( 'Step %1$d of %2$d: %3$s', 'md-codeworks-form-builder' ),
					index + 1,
					steps.length,
					steps[ index ]?.title || ''
				) }
			</p>
		</div>
	);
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
export function FormView( { data, preview = false, onDone, headingId } ) {
	const config = data.formConfig || {};
	const settings = config.settings || {};
	const { locale } = pageSettings();
	const uid = useMemo(
		() => `mdcwfb-${ data.formId || 'preview' }-${ ++instance }`,
		[ data.formId ]
	);

	const [ values, setValues ] = useState( {} );
	const [ errors, setErrors ] = useState( {} );
	const [ index, setIndex ] = useState( 0 );
	const [ status, setStatus ] = useState( null );
	const [ sending, setSending ] = useState( false );
	const [ token, setToken ] = useState( '' );
	const [ honeypot, setHoneypot ] = useState( '' );
	const formRef = useRef( null );

	const steps = visibleSteps( config.steps, values );
	const step = steps[
		Math.min( index, Math.max( 0, steps.length - 1 ) )
	] || { fields: [] };
	const isLast = index >= steps.length - 1;
	const onToken = useCallback( ( value ) => setToken( value ), [] );

	useEffect( () => {
		if ( index > steps.length - 1 ) {
			setIndex( Math.max( 0, steps.length - 1 ) );
		}
	}, [ steps.length, index ] );

	const setValue = ( name, value ) => {
		setValues( ( prev ) => ( { ...prev, [ name ]: value } ) );
		setErrors( ( prev ) =>
			prev[ name ] ? { ...prev, [ name ]: '' } : prev
		);
	};

	const focusFirstError = () => {
		window.requestAnimationFrame( () => {
			const el = formRef.current?.querySelector(
				'.has-error input, .has-error select, .has-error textarea, .has-error button'
			);
			el?.focus();
		} );
	};

	const validateStep = () => {
		const next = {};
		step.fields.forEach( ( field ) => {
			const message = validateField(
				field,
				values[ field.name ],
				values,
				locale
			);
			if ( message ) {
				next[ field.name ] = message;
			}
		} );
		setErrors( next );
		if ( Object.keys( next ).length ) {
			focusFirstError();
			return false;
		}
		return true;
	};

	const scrollTop = () => {
		const top = formRef.current?.closest( '.mdcwfb-card' );
		if ( top && top.getBoundingClientRect().top < 0 ) {
			top.scrollIntoView( { behavior: 'smooth', block: 'start' } );
		}
	};

	const goNext = () => {
		if ( validateStep() ) {
			setIndex( ( i ) => Math.min( steps.length - 1, i + 1 ) );
			setStatus( null );
			scrollTop();
		}
	};

	const reset = () => {
		setValues( {} );
		setErrors( {} );
		setIndex( 0 );
		setToken( '' );
		setStatus( null );
	};

	const submit = async ( event ) => {
		event.preventDefault();
		if ( ! isLast ) {
			goNext();
			return;
		}
		if ( ! validateStep() ) {
			return;
		}
		if ( preview ) {
			setStatus( {
				type: 'success',
				message: __(
					'Preview only: nothing was sent.',
					'md-codeworks-form-builder'
				),
			} );
			return;
		}
		if ( settings.enableRecaptcha && ! token ) {
			setStatus( {
				type: 'error',
				message: __(
					'Please confirm that you are not a robot.',
					'md-codeworks-form-builder'
				),
			} );
			return;
		}

		const body = new window.FormData();
		const plain = {};
		( config.steps || [] ).forEach( ( s ) =>
			( s.fields || [] ).forEach( ( field ) => {
				const value = values[ field.name ];
				if ( field.type === 'file' ) {
					( Array.isArray( value ) ? value : [] ).forEach( ( file ) =>
						body.append( `files[${ field.name }][]`, file )
					);
				} else if ( value !== undefined ) {
					plain[ field.name ] = value;
				}
			} )
		);
		body.append( 'action', 'mdcwfb_submit' );
		body.append( 'nonce', window.MDCWFB?.nonce || '' );
		body.append( 'formId', String( data.formId ) );
		body.append( 'values', JSON.stringify( plain ) );
		body.append( 'recaptcha', token );
		body.append( 'mdcwfb_hp', honeypot );

		setSending( true );
		setStatus( null );
		try {
			const response = await window.fetch( window.MDCWFB.ajaxUrl, {
				method: 'POST',
				credentials: 'same-origin',
				body,
			} );
			const result = await response.json();
			if ( ! result.success ) {
				const serverErrors = result.data?.errors || {};
				setErrors( serverErrors );
				// Jump back to the first step that holds an error.
				const errorStep = steps.findIndex( ( s ) =>
					s.fields.some( ( f ) => serverErrors[ f.name ] )
				);
				if ( errorStep >= 0 ) {
					setIndex( errorStep );
				}
				setStatus( {
					type: 'error',
					message:
						result.data?.message ||
						__(
							'Something went wrong. Please try again.',
							'md-codeworks-form-builder'
						),
				} );
				window.grecaptcha?.reset?.();
				setToken( '' );
				focusFirstError();
				return;
			}
			setStatus( {
				type: 'done',
				message: result.data?.message || settings.successMessage,
			} );
			onDone?.();
		} catch {
			setStatus( {
				type: 'error',
				message: __(
					'Network error. Please check your connection and try again.',
					'md-codeworks-form-builder'
				),
			} );
		} finally {
			setSending( false );
		}
	};

	const title =
		data.showTitle !== false && data.title ? (
			<h2 className="mdcwfb-title" id={ headingId }>
				{ data.title }
			</h2>
		) : null;

	if ( status?.type === 'done' ) {
		return (
			<div className="mdcwfb-success" role="status">
				<span className="mdcwfb-success__icon">
					<Icon name="check" />
				</span>
				<h2 className="mdcwfb-title" id={ headingId }>
					{ __( 'Thank you!', 'md-codeworks-form-builder' ) }
				</h2>
				<p>{ status.message }</p>
				<button
					type="button"
					className="mdcwfb-button mdcwfb-button--ghost"
					onClick={ reset }
				>
					{ __(
						'Send another response',
						'md-codeworks-form-builder'
					) }
				</button>
			</div>
		);
	}

	if ( ! steps.length ) {
		return (
			<>
				{ title }
				<p className="mdcwfb-alert">
					{ __(
						'This form has no fields yet.',
						'md-codeworks-form-builder'
					) }
				</p>
			</>
		);
	}

	return (
		<>
			{ title }
			{ steps.length > 1 && <Progress steps={ steps } index={ index } /> }
			<form
				ref={ formRef }
				className="mdcwfb-form"
				onSubmit={ submit }
				noValidate
			>
				<div className="mdcwfb-grid">
					{ step.fields.map( ( field ) => (
						<FieldShell
							key={ field.id }
							field={ field }
							id={ `${ uid }-${ field.name }` }
							value={ values[ field.name ] }
							error={ errors[ field.name ] }
							values={ values }
							onChange={ ( value ) =>
								setValue( field.name, value )
							}
						/>
					) ) }
				</div>

				<div className="mdcwfb-hp" aria-hidden="true">
					<label htmlFor={ `${ uid }-hp` }>
						{ __(
							'Leave this field empty',
							'md-codeworks-form-builder'
						) }
					</label>
					<input
						id={ `${ uid }-hp` }
						type="text"
						tabIndex={ -1 }
						autoComplete="off"
						value={ honeypot }
						onChange={ ( e ) => setHoneypot( e.target.value ) }
					/>
				</div>

				{ isLast &&
					settings.enableRecaptcha &&
					settings.recaptchaSiteKey &&
					! preview && (
						<Recaptcha
							siteKey={ settings.recaptchaSiteKey }
							onToken={ onToken }
						/>
					) }

				{ status && (
					<div
						className={ `mdcwfb-alert mdcwfb-alert--${ status.type }` }
						role={ status.type === 'error' ? 'alert' : 'status' }
					>
						<Icon
							name={ status.type === 'error' ? 'alert' : 'check' }
						/>
						<span>{ status.message }</span>
					</div>
				) }

				<div className="mdcwfb-actions">
					{ index > 0 && (
						<button
							type="button"
							className="mdcwfb-button mdcwfb-button--ghost"
							onClick={ () =>
								setIndex( ( i ) => Math.max( 0, i - 1 ) )
							}
						>
							<Icon name="arrowLeft" />
							{ __( 'Back', 'md-codeworks-form-builder' ) }
						</button>
					) }
					<button
						type="submit"
						className="mdcwfb-button mdcwfb-button--primary"
						disabled={ sending }
						aria-busy={ sending || undefined }
					>
						{ sending && (
							<span
								className="mdcwfb-spinner"
								aria-hidden="true"
							/>
						) }
						{ isLast &&
							( sending
								? __( 'Sending…', 'md-codeworks-form-builder' )
								: settings.submitText ||
									__(
										'Submit',
										'md-codeworks-form-builder'
									) ) }
						{ ! isLast &&
							__( 'Continue', 'md-codeworks-form-builder' ) }
						{ ! sending && (
							<Icon name={ isLast ? 'send' : 'arrowRight' } />
						) }
					</button>
				</div>
			</form>
		</>
	);
}

const THEME_VARS = [
	'accent',
	'accent-contrast',
	'surface',
	'text',
	'muted',
	'field-bg',
	'field-line',
	'radius',
	'padding',
];

/**
 * Button that opens the form in an accessible popup (focus moves in and back, Escape closes).
 *
 * @param {Object}  props      Props.
 * @param {Object}  props.data Data.
 * @param {Element} props.root Mount node (its CSS custom properties are copied to the popup).
 */
function Popup( { data, root } ) {
	const [ open, setOpen ] = useState( false );
	const triggerRef = useRef( null );
	const dialogRef = useRef( null );
	const headingId = useMemo( () => `mdcwfb-dialog-${ ++instance }`, [] );

	const style = useMemo( () => {
		if ( ! open || ! root ) {
			return {};
		}
		const computed = window.getComputedStyle( root );
		const vars = {};
		THEME_VARS.forEach( ( name ) => {
			const value = computed
				.getPropertyValue( `--mdcwfb-${ name }` )
				.trim();
			if ( value ) {
				vars[ `--mdcwfb-${ name }` ] = value;
			}
		} );
		return vars;
	}, [ open, root ] );

	useEffect( () => {
		if ( ! open ) {
			return undefined;
		}
		const previous = document.activeElement;
		const trigger = triggerRef.current;
		const { overflow } = document.body.style;
		document.body.style.overflow = 'hidden';
		window.requestAnimationFrame( () => {
			dialogRef.current
				?.querySelector(
					'input:not([type=hidden]):not([tabindex="-1"]), select, textarea, button:not(.mdcwfb-modal__close)'
				)
				?.focus();
		} );
		const onKey = ( event ) => {
			if ( event.key === 'Escape' ) {
				setOpen( false );
			}
			if ( event.key === 'Tab' && dialogRef.current ) {
				const items = Array.from(
					dialogRef.current.querySelectorAll(
						'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select, textarea, [tabindex="0"]'
					)
				).filter( ( el ) => el.offsetParent !== null );
				if ( ! items.length ) {
					return;
				}
				const first = items[ 0 ];
				const last = items[ items.length - 1 ];
				if ( event.shiftKey && document.activeElement === first ) {
					event.preventDefault();
					last.focus();
				} else if (
					! event.shiftKey &&
					document.activeElement === last
				) {
					event.preventDefault();
					first.focus();
				}
			}
		};
		document.addEventListener( 'keydown', onKey );
		return () => {
			document.body.style.overflow = overflow;
			document.removeEventListener( 'keydown', onKey );
			( previous || trigger )?.focus?.();
		};
	}, [ open ] );

	return (
		<>
			<button
				type="button"
				ref={ triggerRef }
				className="mdcwfb-button mdcwfb-button--primary mdcwfb-trigger"
				aria-haspopup="dialog"
				onClick={ () => setOpen( true ) }
			>
				{ data.buttonText ||
					__( 'Open form', 'md-codeworks-form-builder' ) }
			</button>
			{ open &&
				createPortal(
					<div
						className="mdcwfb-root mdcwfb-overlay"
						role="presentation"
						style={ style }
						onMouseDown={ ( e ) =>
							e.target === e.currentTarget && setOpen( false )
						}
					>
						<div
							className="mdcwfb-card mdcwfb-modal"
							role="dialog"
							aria-modal="true"
							aria-labelledby={ headingId }
							ref={ dialogRef }
						>
							<button
								type="button"
								className="mdcwfb-icon-button mdcwfb-modal__close"
								onClick={ () => setOpen( false ) }
								aria-label={ __(
									'Close',
									'md-codeworks-form-builder'
								) }
							>
								<Icon name="close" />
							</button>
							<FormView
								data={ { ...data, showTitle: true } }
								headingId={ headingId }
							/>
						</div>
					</div>,
					document.body
				) }
		</>
	);
}

/**
 * Root component for one [mdcwfb_form] placement.
 *
 * @param {Object}  props      Props.
 * @param {Object}  props.data Data.
 * @param {Element} props.root Mount node.
 */
export function App( { data, root } ) {
	if ( data.displayMode === 'modal' ) {
		return <Popup data={ data } root={ root } />;
	}
	return (
		<div className="mdcwfb-card">
			<FormView data={ data } />
		</div>
	);
}
