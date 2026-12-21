<?php
/**
 * Plugin settings (MD Forms › Settings): privacy, Google reCAPTCHA keys and uninstall options.
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Settings page.
 */
class Settings {

	const OPTION = 'mdcwfb_settings';
	const PAGE   = 'mdcwfb-settings';

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( 'admin_menu', array( __CLASS__, 'admin_menu' ), 20 );
		add_action( 'admin_init', array( __CLASS__, 'register' ) );
	}

	/**
	 * Default values.
	 *
	 * @return array
	 */
	public static function defaults() {
		return array(
			'store_ip'             => false,
			'remove_data'          => false,
			'recaptcha_site_key'   => '',
			'recaptcha_secret_key' => '',
		);
	}

	/**
	 * Google reCAPTCHA v2 keys shared by all forms.
	 *
	 * @return array{site: string, secret: string}
	 */
	public static function recaptcha_keys() {
		return array(
			'site'   => (string) self::get( 'recaptcha_site_key' ),
			'secret' => (string) self::get( 'recaptcha_secret_key' ),
		);
	}

	/**
	 * Whether both reCAPTCHA keys are saved, so forms that turn reCAPTCHA on can use it.
	 *
	 * @return bool
	 */
	public static function recaptcha_ready() {
		$keys = self::recaptcha_keys();
		return '' !== $keys['site'] && '' !== $keys['secret'];
	}

	/**
	 * One setting.
	 *
	 * @param string $key Key.
	 * @return mixed
	 */
	public static function get( $key ) {
		$settings = wp_parse_args( (array) get_option( self::OPTION, array() ), self::defaults() );
		return $settings[ $key ] ?? null;
	}

	/**
	 * Settings page URL.
	 *
	 * @return string
	 */
	public static function url() {
		return admin_url( 'edit.php?post_type=' . CPT::POST_TYPE . '&page=' . self::PAGE );
	}

	/**
	 * Adds the page.
	 */
	public static function admin_menu() {
		add_submenu_page( 'edit.php?post_type=' . CPT::POST_TYPE, __( 'Form Builder Settings', 'md-codeworks-form-builder' ), __( 'Settings', 'md-codeworks-form-builder' ), 'manage_options', self::PAGE, array( __CLASS__, 'render' ) );
	}

	/**
	 * Registers the option.
	 */
	public static function register() {
		register_setting(
			'mdcwfb_settings',
			self::OPTION,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( __CLASS__, 'sanitize' ),
				'default'           => self::defaults(),
			)
		);
	}

	/**
	 * Sanitizes the option.
	 *
	 * @param mixed $input Raw input.
	 * @return array
	 */
	public static function sanitize( $input ) {
		$input = is_array( $input ) ? $input : array();

		// The secret key field is never printed back into the page: an empty field keeps the saved key.
		$secret = sanitize_text_field( (string) ( $input['recaptcha_secret_key'] ?? '' ) );
		if ( '' === $secret && empty( $input['recaptcha_clear_secret'] ) ) {
			$secret = (string) self::get( 'recaptcha_secret_key' );
		}

		return array(
			'store_ip'             => ! empty( $input['store_ip'] ),
			'remove_data'          => ! empty( $input['remove_data'] ),
			'recaptcha_site_key'   => sanitize_text_field( (string) ( $input['recaptcha_site_key'] ?? '' ) ),
			'recaptcha_secret_key' => $secret,
		);
	}

	/**
	 * Prints the page.
	 */
	public static function render() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$rows = array(
			'store_ip'    => array(
				__( 'Visitor details', 'md-codeworks-form-builder' ),
				__( 'Save the visitor\'s IP address and browser with each entry', 'md-codeworks-form-builder' ),
				__( 'Off by default for privacy. Useful to trace spam.', 'md-codeworks-form-builder' ),
			),
			'remove_data' => array(
				__( 'Uninstall', 'md-codeworks-form-builder' ),
				__( 'Delete all forms, entries and uploaded files when the plugin is deleted', 'md-codeworks-form-builder' ),
				__( 'Leave this off to keep your data if you reinstall the plugin later.', 'md-codeworks-form-builder' ),
			),
		);
		echo '<div class="wrap mdcwfb-wrap"><div class="mdcwfb-page-header"><div><h1 class="mdcwfb-title">' . esc_html__( 'Settings', 'md-codeworks-form-builder' ) . '</h1></div></div><hr class="wp-header-end">';
		settings_errors();
		echo '<form method="post" action="options.php" class="mdcwfb-card mdcwfb-settings">';
		settings_fields( 'mdcwfb_settings' );
		foreach ( $rows as $key => $row ) {
			$id = 'mdcwfb-setting-' . $key;
			echo '<div class="mdcwfb-setting"><div class="mdcwfb-setting-label">' . esc_html( $row[0] ) . '</div><div>';
			echo '<label for="' . esc_attr( $id ) . '" class="mdcwfb-toggle"><input type="checkbox" id="' . esc_attr( $id ) . '" name="' . esc_attr( self::OPTION . '[' . $key . ']' ) . '" value="1"' . checked( (bool) self::get( $key ), true, false ) . '> <span>' . esc_html( $row[1] ) . '</span></label>';
			echo '<p class="description">' . esc_html( $row[2] ) . '</p></div></div>';
		}
		self::render_recaptcha();
		submit_button();
		echo '</form></div>';
	}

	/**
	 * Prints the Google reCAPTCHA keys row.
	 */
	private static function render_recaptcha() {
		$keys       = self::recaptcha_keys();
		$has_secret = '' !== $keys['secret'];
		$name       = self::OPTION;

		echo '<div class="mdcwfb-setting"><div class="mdcwfb-setting-label">' . esc_html__( 'Google reCAPTCHA v2', 'md-codeworks-form-builder' ) . '</div><div class="mdcwfb-setting-fields">';
		echo '<p class="description">' . esc_html__( 'Every form has a hidden honeypot field. For more protection, enter the keys of a reCAPTCHA v2 "I\'m not a robot" checkbox here, then turn on "Use Google reCAPTCHA v2" in the Settings tab of each form that should use it.', 'md-codeworks-form-builder' ) . ' <a href="https://www.google.com/recaptcha/admin" target="_blank" rel="noopener noreferrer">' . esc_html__( 'Get keys from Google', 'md-codeworks-form-builder' ) . '</a></p>';

		echo '<p><label for="mdcwfb-recaptcha-site" class="mdcwfb-field-label">' . esc_html__( 'Site key', 'md-codeworks-form-builder' ) . '</label>';
		echo '<input type="text" id="mdcwfb-recaptcha-site" class="regular-text code" autocomplete="off" spellcheck="false" name="' . esc_attr( $name . '[recaptcha_site_key]' ) . '" value="' . esc_attr( $keys['site'] ) . '"></p>';

		echo '<p><label for="mdcwfb-recaptcha-secret" class="mdcwfb-field-label">' . esc_html__( 'Secret key', 'md-codeworks-form-builder' ) . '</label>';
		echo '<input type="password" id="mdcwfb-recaptcha-secret" class="regular-text" autocomplete="new-password" spellcheck="false" name="' . esc_attr( $name . '[recaptcha_secret_key]' ) . '" value="" placeholder="' . esc_attr( $has_secret ? __( 'Saved. Leave empty to keep it.', 'md-codeworks-form-builder' ) : '' ) . '"></p>';
		echo '<p class="description">' . esc_html__( 'The secret key stays on the server and is never shown again or sent to visitors.', 'md-codeworks-form-builder' ) . '</p>';

		if ( $has_secret ) {
			echo '<p><label class="mdcwfb-toggle"><input type="checkbox" name="' . esc_attr( $name . '[recaptcha_clear_secret]' ) . '" value="1"> <span>' . esc_html__( 'Remove the saved secret key', 'md-codeworks-form-builder' ) . '</span></label></p>';
		}

		if ( self::recaptcha_ready() ) {
			echo '<p class="mdcwfb-status is-ok">' . esc_html__( 'Keys saved. reCAPTCHA is available to your forms.', 'md-codeworks-form-builder' ) . '</p>';
		} else {
			echo '<p class="mdcwfb-status is-warning">' . esc_html__( 'Both keys are needed. Until then, reCAPTCHA stays off on every form.', 'md-codeworks-form-builder' ) . '</p>';
		}
		echo '</div></div>';
	}
}
