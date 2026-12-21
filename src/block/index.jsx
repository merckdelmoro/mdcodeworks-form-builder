/**
 * The "MD Form" block. Its output on the site is rendered by PHP (Block::render()), through the
 * same code as the [mdcwfb_form] shortcode. The editor shows the real form as a disabled preview.
 */
/* eslint-disable import/no-unresolved -- These packages come from WordPress and are not bundled (see webpack.config.js). */
import apiFetch from '@wordpress/api-fetch';
import { InspectorControls, useBlockProps } from '@wordpress/block-editor';
import { createBlock, registerBlockType } from '@wordpress/blocks';
/* eslint-enable import/no-unresolved */
import {
	Disabled,
	ExternalLink,
	Notice,
	PanelBody,
	Placeholder,
	SelectControl,
	Spinner,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { FormView } from '../frontend/form';
import metadata from './block.json';
import { fromShortcode, isFormShortcode } from './shortcode';

const { adminUrl = '' } = window.MDCWFBAdmin || {};

/**
 * Loads a REST path. The result is ignored when the path changes or the block is removed first.
 *
 * @param {string} path REST path, or '' to load nothing.
 * @return {{data: *, error: string}} Result; both are empty while loading.
 */
function useRest( path ) {
	const [ result, setResult ] = useState( { path: '' } );
	useEffect( () => {
		if ( ! path ) {
			return undefined;
		}
		let active = true;
		apiFetch( { path } ).then(
			( data ) => active && setResult( { path, data } ),
			( error ) =>
				active &&
				setResult( {
					path,
					error:
						error?.message ||
						__(
							'The forms could not be loaded.',
							'md-codeworks-form-builder'
						),
				} )
		);
		return () => {
			active = false;
		};
	}, [ path ] );
	return result.path === path ? result : {};
}

/**
 * Preview of the chosen form.
 *
 * @param {Object} props            Props.
 * @param {Object} props.attributes Block attributes.
 * @param {Object} props.form       Form from the REST API: id, title and public config.
 */
function Preview( { attributes, form } ) {
	if ( attributes.display === 'modal' ) {
		return (
			<div className="mdcwfb-root">
				<button
					type="button"
					className="mdcwfb-button mdcwfb-button--primary mdcwfb-trigger"
				>
					{ attributes.buttonText ||
						__( 'Open form', 'md-codeworks-form-builder' ) }
				</button>
			</div>
		);
	}
	return (
		<div className="mdcwfb-root">
			<div className="mdcwfb-card">
				<FormView
					data={ {
						formId: form.id,
						title: attributes.title || form.title,
						showTitle: attributes.showTitle,
						formConfig: form.config,
					} }
					preview
				/>
			</div>
		</div>
	);
}

/**
 * Block in the editor.
 *
 * @param {Object}   props               Props.
 * @param {Object}   props.attributes    Attributes.
 * @param {Function} props.setAttributes Setter.
 */
function Edit( { attributes, setAttributes } ) {
	const { formId, display, title, showTitle, buttonText } = attributes;
	const blockProps = useBlockProps();
	const list = useRest( '/mdcwfb/v1/forms' );
	const form = useRest( formId ? `/mdcwfb/v1/forms/${ formId }` : '' );
	const forms = list.data || [];
	const isModal = display === 'modal';

	const picker = (
		<SelectControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ __( 'Form', 'md-codeworks-form-builder' ) }
			value={ String( formId || '' ) }
			options={ [
				{
					value: '',
					label: __( 'Select a form', 'md-codeworks-form-builder' ),
				},
				...forms.map( ( f ) => ( {
					value: String( f.id ),
					label: f.title,
				} ) ),
			] }
			onChange={ ( value ) =>
				setAttributes( { formId: Number( value ) || 0 } )
			}
		/>
	);

	const controls = (
		<InspectorControls>
			<PanelBody title={ __( 'Form', 'md-codeworks-form-builder' ) }>
				{ picker }
				{ formId > 0 && adminUrl && (
					<p>
						<ExternalLink
							href={ `${ adminUrl }post.php?post=${ formId }&action=edit` }
						>
							{ __(
								'Edit this form',
								'md-codeworks-form-builder'
							) }
						</ExternalLink>
					</p>
				) }
				<SelectControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Display', 'md-codeworks-form-builder' ) }
					value={ display }
					options={ [
						{
							value: 'inline',
							label: __(
								'Inline form',
								'md-codeworks-form-builder'
							),
						},
						{
							value: 'modal',
							label: __(
								'Button that opens a popup',
								'md-codeworks-form-builder'
							),
						},
					] }
					onChange={ ( value ) =>
						setAttributes( { display: value } )
					}
				/>
				{ isModal && (
					<TextControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __(
							'Button text',
							'md-codeworks-form-builder'
						) }
						value={ buttonText }
						placeholder={ __(
							'Open form',
							'md-codeworks-form-builder'
						) }
						onChange={ ( value ) =>
							setAttributes( { buttonText: value } )
						}
					/>
				) }
				{ ! isModal && (
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Show title',
							'md-codeworks-form-builder'
						) }
						checked={ showTitle }
						onChange={ ( value ) =>
							setAttributes( { showTitle: value } )
						}
					/>
				) }
				{ ( isModal || showTitle ) && (
					<TextControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Title', 'md-codeworks-form-builder' ) }
						value={ title }
						placeholder={ form.data?.title || '' }
						help={ __(
							'Leave empty to use the name of the form.',
							'md-codeworks-form-builder'
						) }
						onChange={ ( value ) =>
							setAttributes( { title: value } )
						}
					/>
				) }
			</PanelBody>
		</InspectorControls>
	);

	if ( formId && form.data ) {
		return (
			<div { ...blockProps }>
				{ controls }
				<Disabled>
					<Preview
						key={ formId }
						attributes={ attributes }
						form={ form.data }
					/>
				</Disabled>
			</div>
		);
	}

	const error = list.error || form.error;
	const loading = ! error && ( ! list.data || formId > 0 );
	return (
		<div { ...blockProps }>
			{ controls }
			<Placeholder
				icon="feedback"
				label={ __( 'MD Form', 'md-codeworks-form-builder' ) }
				instructions={
					list.data && ! forms.length
						? __(
								'There are no published forms yet.',
								'md-codeworks-form-builder'
							)
						: __(
								'Choose the form to show here.',
								'md-codeworks-form-builder'
							)
				}
			>
				{ error && (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) }
				{ loading && <Spinner /> }
				{ ! loading && forms.length > 0 && picker }
				{ list.data && ! forms.length && adminUrl && (
					<ExternalLink
						href={ `${ adminUrl }post-new.php?post_type=mdcwfb_form` }
					>
						{ __( 'Create a form', 'md-codeworks-form-builder' ) }
					</ExternalLink>
				) }
			</Placeholder>
		</div>
	);
}

registerBlockType( metadata.name, {
	edit: Edit,
	// Rendered by PHP.
	save: () => null,
	transforms: {
		from: [
			{
				type: 'block',
				blocks: [ 'core/shortcode' ],
				isMatch: ( { text } ) => isFormShortcode( text ),
				transform: ( { text } ) =>
					createBlock( metadata.name, fromShortcode( text ) ),
			},
		],
	},
} );
