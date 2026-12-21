<?php
/**
 * The "Form" post type, its builder meta box and the saved form configuration.
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Form post type.
 */
class CPT {

	const POST_TYPE = 'mdcwfb_form';
	const META_KEY  = '_mdcwfb_config';

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( 'init', array( __CLASS__, 'register' ) );
		add_action( 'add_meta_boxes_' . self::POST_TYPE, array( __CLASS__, 'add_meta_boxes' ) );
		add_action( 'save_post_' . self::POST_TYPE, array( __CLASS__, 'save' ) );
	}

	/**
	 * Registers the post type. Forms are private: they are shown only through the shortcode or widgets.
	 */
	public static function register() {
		register_post_type(
			self::POST_TYPE,
			array(
				'labels'          => array(
					'name'               => __( 'Forms', 'md-codeworks-form-builder' ),
					'singular_name'      => __( 'Form', 'md-codeworks-form-builder' ),
					'add_new'            => __( 'Add New Form', 'md-codeworks-form-builder' ),
					'add_new_item'       => __( 'Add New Form', 'md-codeworks-form-builder' ),
					'edit_item'          => __( 'Edit Form', 'md-codeworks-form-builder' ),
					'new_item'           => __( 'New Form', 'md-codeworks-form-builder' ),
					'search_items'       => __( 'Search Forms', 'md-codeworks-form-builder' ),
					'not_found'          => __( 'No forms yet. Create your first form to get started.', 'md-codeworks-form-builder' ),
					'not_found_in_trash' => __( 'No forms found in Trash.', 'md-codeworks-form-builder' ),
					'all_items'          => __( 'All Forms', 'md-codeworks-form-builder' ),
					'menu_name'          => __( 'MD Forms', 'md-codeworks-form-builder' ),
				),
				'public'          => false,
				'show_ui'         => true,
				'show_in_menu'    => true,
				'show_in_rest'    => false,
				'menu_position'   => 26,
				'menu_icon'       => 'dashicons-feedback',
				'supports'        => array( 'title' ),
				'capability_type' => 'post',
				'map_meta_cap'    => true,
			)
		);
	}

	/**
	 * Adds the builder and the "How to use" box.
	 */
	public static function add_meta_boxes() {
		add_meta_box( 'mdcwfb-builder', __( 'Form Builder', 'md-codeworks-form-builder' ), array( __CLASS__, 'render_builder' ), self::POST_TYPE, 'normal', 'high' );
		add_meta_box( 'mdcwfb-usage', __( 'Display this form', 'md-codeworks-form-builder' ), array( __CLASS__, 'render_usage' ), self::POST_TYPE, 'side', 'default' );
	}

	/**
	 * Prints the mount point of the React builder.
	 *
	 * @param \WP_Post $post Form.
	 */
	public static function render_builder( $post ) {
		wp_nonce_field( 'mdcwfb_save_form', 'mdcwfb_save_form_nonce' );
		$config = self::get_config( $post->ID );
		$json   = wp_json_encode( $config );
		echo '<input type="hidden" id="mdcwfb-config-input" name="mdcwfb_config" value="' . esc_attr( $json ) . '">';
		echo '<div id="mdcwfb-admin-root" data-config="' . esc_attr( $json ) . '"><p class="mdcwfb-loading">' . esc_html__( 'Loading the form builder…', 'md-codeworks-form-builder' ) . '</p></div>';
		echo '<noscript><p>' . esc_html__( 'The form builder needs JavaScript.', 'md-codeworks-form-builder' ) . '</p></noscript>';
	}

	/**
	 * Prints the shortcode and links to the entries.
	 *
	 * @param \WP_Post $post Form.
	 */
	public static function render_usage( $post ) {
		if ( 'auto-draft' === $post->post_status ) {
			echo '<p>' . esc_html__( 'Publish the form to get its shortcode.', 'md-codeworks-form-builder' ) . '</p>';
			return;
		}
		echo '<p class="description">' . esc_html__( 'In the block editor, add the "MD Form" block. Anywhere else, use a shortcode.', 'md-codeworks-form-builder' ) . '</p>';
		echo '<p>' . esc_html__( 'Inline form:', 'md-codeworks-form-builder' ) . '</p>';
		echo '<input type="text" class="mdcwfb-shortcode-input widefat" readonly value="' . esc_attr( Shortcode::example( $post->ID, 'inline' ) ) . '">';
		echo '<p>' . esc_html__( 'Button that opens a popup:', 'md-codeworks-form-builder' ) . '</p>';
		echo '<input type="text" class="mdcwfb-shortcode-input widefat" readonly value="' . esc_attr( Shortcode::example( $post->ID, 'modal' ) ) . '">';
		echo '<p class="description">' . esc_html__( 'With Elementor, use the "MD Form" or "MD Form Popup" widget.', 'md-codeworks-form-builder' ) . '</p>';
		if ( current_user_can( Entries::capability() ) ) {
			printf(
				'<p><a class="button" href="%s">%s</a></p>',
				esc_url( Entries::url( array( 'form_id' => $post->ID ) ) ),
				esc_html__( 'View entries', 'md-codeworks-form-builder' )
			);
		}
	}

	/**
	 * Returns a form's configuration, or the default one.
	 *
	 * @param int $form_id Form ID.
	 * @return array
	 */
	public static function get_config( $form_id ) {
		$config = get_post_meta( $form_id, self::META_KEY, true );
		return ( is_array( $config ) && ! empty( $config['steps'] ) ) ? $config : self::default_config();
	}

	/**
	 * Configuration for new forms.
	 *
	 * @return array
	 */
	public static function default_config() {
		return self::sanitize_config(
			array(
				'settings' => array(
					'emailTo'        => get_option( 'admin_email' ),
					'emailSubject'   => __( 'New form submission', 'md-codeworks-form-builder' ),
					'successMessage' => __( 'Thank you. Your message has been sent.', 'md-codeworks-form-builder' ),
					'submitText'     => __( 'Submit', 'md-codeworks-form-builder' ),
					'sendEmail'      => true,
					'attachUploads'  => true,
				),
				'steps'    => array(
					array(
						'id'     => 'step_1',
						'title'  => __( 'Step 1', 'md-codeworks-form-builder' ),
						'fields' => array(
							array(
								'id'       => 'field_name',
								'label'    => __( 'Name', 'md-codeworks-form-builder' ),
								'name'     => 'name',
								'type'     => 'text',
								'required' => true,
								'width'    => 'half',
							),
							array(
								'id'       => 'field_email',
								'label'    => __( 'Email', 'md-codeworks-form-builder' ),
								'name'     => 'email',
								'type'     => 'email',
								'required' => true,
								'width'    => 'half',
							),
							array(
								'id'    => 'field_message',
								'label' => __( 'Message', 'md-codeworks-form-builder' ),
								'name'  => 'message',
								'type'  => 'textarea',
							),
						),
					),
				),
			)
		);
	}

	/**
	 * Saves the builder configuration.
	 *
	 * @param int $post_id Form ID.
	 */
	public static function save( $post_id ) {
		if ( ! isset( $_POST['mdcwfb_save_form_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['mdcwfb_save_form_nonce'] ) ), 'mdcwfb_save_form' ) ) {
			return;
		}
		if ( ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) || wp_is_post_revision( $post_id ) ) {
			return;
		}
		if ( ! current_user_can( 'edit_post', $post_id ) || empty( $_POST['mdcwfb_config'] ) ) {
			return;
		}
		// phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- JSON document; every value is sanitized by sanitize_config() below.
		$config = json_decode( wp_unslash( $_POST['mdcwfb_config'] ), true );
		if ( is_array( $config ) ) {
			update_post_meta( $post_id, self::META_KEY, self::sanitize_config( $config ) );
		}
	}

	/**
	 * Sanitizes a whole form configuration.
	 *
	 * @param mixed $config Raw configuration.
	 * @return array
	 */
	public static function sanitize_config( $config ) {
		$config   = is_array( $config ) ? $config : array();
		$settings = is_array( $config['settings'] ?? null ) ? $config['settings'] : array();
		$email_to = array();
		foreach ( explode( ',', (string) ( $settings['emailTo'] ?? '' ) ) as $address ) {
			$address = sanitize_email( trim( $address ) );
			if ( is_email( $address ) ) {
				$email_to[] = $address;
			}
		}

		$clean = array(
			'settings' => array(
				'emailTo'            => implode( ', ', $email_to ),
				'emailSubject'       => sanitize_text_field( (string) ( $settings['emailSubject'] ?? '' ) ),
				'successMessage'     => sanitize_text_field( (string) ( $settings['successMessage'] ?? '' ) ),
				'submitText'         => sanitize_text_field( (string) ( $settings['submitText'] ?? '' ) ),
				'sendEmail'          => ! array_key_exists( 'sendEmail', $settings ) || ! empty( $settings['sendEmail'] ),
				'attachUploads'      => ! empty( $settings['attachUploads'] ),
				'enableRecaptcha'    => ! empty( $settings['enableRecaptcha'] ),
			),
			'steps'    => array(),
		);

		$names = array();
		foreach ( (array) ( $config['steps'] ?? array() ) as $index => $step ) {
			if ( ! is_array( $step ) ) {
				continue;
			}
			$clean_step = array(
				'id'     => sanitize_key( $step['id'] ?? '' ) ? sanitize_key( $step['id'] ) : 'step_' . ( $index + 1 ),
				'title'  => sanitize_text_field( (string) ( $step['title'] ?? '' ) ),
				'fields' => array(),
			);
			foreach ( (array) ( $step['fields'] ?? array() ) as $field ) {
				$field = Fields::sanitize_definition( $field );
				// Field names are entry keys, so they must be unique within the form.
				$base   = $field['name'];
				$suffix = 2;
				while ( isset( $names[ $field['name'] ] ) ) {
					$field['name'] = $base . '_' . $suffix++;
				}
				$names[ $field['name'] ] = true;
				$clean_step['fields'][]  = $field;
			}
			$clean['steps'][] = $clean_step;
		}

		if ( empty( $clean['steps'] ) ) {
			$clean['steps'][] = array(
				'id'     => 'step_1',
				'title'  => __( 'Step 1', 'md-codeworks-form-builder' ),
				'fields' => array(),
			);
		}
		return $clean;
	}

	/**
	 * The configuration sent to visitors' browsers: no recipient address and no reCAPTCHA secret.
	 * The reCAPTCHA site key comes from the plugin settings (MD Forms › Settings).
	 *
	 * @param array $config Full configuration.
	 * @return array
	 */
	public static function public_config( $config ) {
		$settings  = $config['settings'] ?? array();
		$recaptcha = ! empty( $settings['enableRecaptcha'] ) && Settings::recaptcha_ready();
		return array(
			'settings' => array(
				'successMessage'   => $settings['successMessage'] ?? '',
				'submitText'       => $settings['submitText'] ?? '',
				'enableRecaptcha'  => $recaptcha,
				'recaptchaSiteKey' => $recaptcha ? Settings::recaptcha_keys()['site'] : '',
			),
			'steps'    => $config['steps'] ?? array(),
		);
	}

	/**
	 * Published forms as ID => title, for the block and the Elementor widgets.
	 *
	 * @return array<int|string, string>
	 */
	public static function forms_for_select() {
		$posts   = get_posts(
			array(
				'post_type'      => self::POST_TYPE,
				'post_status'    => 'publish',
				'posts_per_page' => 200,
				'orderby'        => 'title',
				'order'          => 'ASC',
				'no_found_rows'  => true,
			)
		);
		$options = array( '' => __( 'Select a form', 'md-codeworks-form-builder' ) );
		foreach ( $posts as $post ) {
			/* translators: %d: form ID. */
			$options[ $post->ID ] = $post->post_title ? $post->post_title : sprintf( __( 'Form #%d', 'md-codeworks-form-builder' ), $post->ID );
		}
		return $options;
	}
}
