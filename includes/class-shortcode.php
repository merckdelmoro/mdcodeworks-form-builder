<?php
/**
 * The [mdcwfb_form] shortcode. The block and the Elementor widgets render through it too.
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Shortcode.
 */
class Shortcode {

	const TAG = 'mdcwfb_form';

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( 'init', array( __CLASS__, 'register' ) );
	}

	/**
	 * Registers the shortcode, and the old [merck_form] tag on sites that used the plugin's earlier name.
	 */
	public static function register() {
		add_shortcode( self::TAG, array( __CLASS__, 'render' ) );
		if ( 'imported' === get_option( Installer::LEGACY_OPTION ) && ! shortcode_exists( 'merck_form' ) ) {
			add_shortcode( 'merck_form', array( __CLASS__, 'render' ) );
		}
	}

	/**
	 * Example shortcode for a form.
	 *
	 * @param int    $form_id Form ID.
	 * @param string $display inline or modal.
	 * @return string
	 */
	public static function example( $form_id, $display = 'inline' ) {
		return 'modal' === $display
			? sprintf( '[%s id="%d" display="modal" button_text="%s"]', self::TAG, $form_id, esc_attr__( 'Contact us', 'md-codeworks-form-builder' ) )
			: sprintf( '[%s id="%d"]', self::TAG, $form_id );
	}

	/**
	 * Prints the mount point of a form. The visible form is drawn by build/frontend/index.js.
	 *
	 * @param array|string $atts Attributes.
	 * @return string
	 */
	public static function render( $atts ) {
		$atts = shortcode_atts(
			array(
				'id'          => 0,
				'display'     => 'inline',
				'button_text' => __( 'Open form', 'md-codeworks-form-builder' ),
				'title'       => '',
				'modal_title' => '',
				'show_title'  => 'yes',
			),
			$atts,
			self::TAG
		);

		$form_id = absint( $atts['id'] );
		if ( ! $form_id || CPT::POST_TYPE !== get_post_type( $form_id ) || 'publish' !== get_post_status( $form_id ) ) {
			return current_user_can( 'edit_posts' )
				? '<div class="mdcwfb-notice">' . esc_html__( 'MD Codeworks - Form Builder: choose a published form.', 'md-codeworks-form-builder' ) . '</div>'
				: '';
		}

		wp_enqueue_script( 'mdcwfb-frontend' );
		wp_enqueue_style( 'mdcwfb-frontend' );

		$title = $atts['title'] ? $atts['title'] : $atts['modal_title'];
		$data  = array(
			'formId'      => $form_id,
			'displayMode' => 'modal' === $atts['display'] ? 'modal' : 'inline',
			'buttonText'  => sanitize_text_field( $atts['button_text'] ),
			'title'       => sanitize_text_field( $title ? $title : get_the_title( $form_id ) ),
			'showTitle'   => ! in_array( strtolower( (string) $atts['show_title'] ), array( 'no', 'false', '0' ), true ),
			'formConfig'  => CPT::public_config( CPT::get_config( $form_id ) ),
		);

		return '<div class="mdcwfb-root" data-config="' . esc_attr( (string) wp_json_encode( $data ) ) . '"><noscript>' . esc_html__( 'Please enable JavaScript to use this form.', 'md-codeworks-form-builder' ) . '</noscript></div>';
	}
}
