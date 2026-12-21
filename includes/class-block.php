<?php
/**
 * The "MD Form" block (mdcwfb/form) and the read-only REST routes its editor uses.
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Block editor support.
 */
class Block {

	const REST_NAMESPACE = 'mdcwfb/v1';

	/**
	 * Hooks.
	 */
	public static function init() {
		// After Plugin::register_assets(), which registers the style the block uses in the editor.
		add_action( 'init', array( __CLASS__, 'register' ), 11 );
		add_action( 'rest_api_init', array( __CLASS__, 'register_routes' ) );
		add_action( 'enqueue_block_editor_assets', array( __CLASS__, 'editor_data' ) );
	}

	/**
	 * Registers the block from build/block/block.json.
	 */
	public static function register() {
		register_block_type( MDCWFB_PATH . 'build/block', array( 'render_callback' => array( __CLASS__, 'render' ) ) );
	}

	/**
	 * Prints the form through the shortcode, so both always give the same result.
	 *
	 * @param array $attributes Block attributes.
	 * @return string
	 */
	public static function render( $attributes ) {
		$args = array(
			'id'         => absint( $attributes['formId'] ?? 0 ),
			'display'    => (string) ( $attributes['display'] ?? 'inline' ),
			'title'      => (string) ( $attributes['title'] ?? '' ),
			'show_title' => ( $attributes['showTitle'] ?? true ) ? 'yes' : 'no',
		);
		if ( ! empty( $attributes['buttonText'] ) ) {
			$args['button_text'] = (string) $attributes['buttonText'];
		}
		$html = Shortcode::render( $args );
		return $html ? '<div ' . get_block_wrapper_attributes() . '>' . $html . '</div>' : '';
	}

	/**
	 * Passes the calendar's week start and the admin URL to the block's editor script.
	 */
	public static function editor_data() {
		wp_localize_script(
			generate_block_asset_handle( 'mdcwfb/form', 'editorScript' ),
			'MDCWFBAdmin',
			array(
				'startOfWeek' => (int) get_option( 'start_of_week', 0 ),
				'adminUrl'    => admin_url(),
			)
		);
	}

	/**
	 * Registers the routes: the list of published forms, and one form with its public configuration.
	 */
	public static function register_routes() {
		$can_edit = static function () {
			return current_user_can( 'edit_posts' );
		};
		register_rest_route(
			self::REST_NAMESPACE,
			'/forms',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'rest_forms' ),
				'permission_callback' => $can_edit,
			)
		);
		register_rest_route(
			self::REST_NAMESPACE,
			'/forms/(?P<id>\d+)',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'rest_form' ),
				'permission_callback' => $can_edit,
				'args'                => array(
					'id' => array(
						'type'     => 'integer',
						'required' => true,
					),
				),
			)
		);
	}

	/**
	 * Published forms.
	 *
	 * @return \WP_REST_Response
	 */
	public static function rest_forms() {
		$forms = array();
		foreach ( CPT::forms_for_select() as $id => $title ) {
			if ( $id ) {
				$forms[] = array(
					'id'    => (int) $id,
					'title' => $title,
				);
			}
		}
		return rest_ensure_response( $forms );
	}

	/**
	 * One published form. Only the configuration that visitors get is returned, never the recipients.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function rest_form( $request ) {
		$id = absint( $request['id'] );
		if ( CPT::POST_TYPE !== get_post_type( $id ) || 'publish' !== get_post_status( $id ) ) {
			return new \WP_Error( 'mdcwfb_form_not_found', __( 'This form does not exist or is not published.', 'md-codeworks-form-builder' ), array( 'status' => 404 ) );
		}
		return rest_ensure_response(
			array(
				'id'     => $id,
				'title'  => html_entity_decode( get_the_title( $id ), ENT_QUOTES, 'UTF-8' ),
				'config' => CPT::public_config( CPT::get_config( $id ) ),
			)
		);
	}
}
