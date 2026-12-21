<?php
/**
 * Plugin bootstrap: loads the classes, registers assets and wires the integrations.
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once MDCWFB_PATH . 'includes/class-installer.php';
require_once MDCWFB_PATH . 'includes/class-fields.php';
require_once MDCWFB_PATH . 'includes/class-cpt.php';
require_once MDCWFB_PATH . 'includes/class-uploads.php';
require_once MDCWFB_PATH . 'includes/class-entries.php';
require_once MDCWFB_PATH . 'includes/class-submission.php';
require_once MDCWFB_PATH . 'includes/class-shortcode.php';
require_once MDCWFB_PATH . 'includes/class-block.php';
require_once MDCWFB_PATH . 'includes/class-settings.php';
require_once MDCWFB_PATH . 'includes/class-admin.php';

/**
 * Main plugin class (singleton).
 */
final class Plugin {

	/**
	 * Single instance.
	 *
	 * @var Plugin|null
	 */
	private static $instance = null;

	/**
	 * Returns the single instance.
	 *
	 * @return Plugin
	 */
	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Hooks everything up.
	 */
	private function __construct() {
		Installer::init();
		CPT::init();
		Uploads::init();
		Entries::init();
		Submission::init();
		Shortcode::init();
		Block::init();
		Settings::init();
		Admin::init();

		add_action( 'init', array( $this, 'register_assets' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin_assets' ) );
		add_action( 'plugins_loaded', array( $this, 'load_integrations' ) );
		add_filter( 'plugin_action_links_' . MDCWFB_BASENAME, array( $this, 'action_links' ) );
		add_filter( 'plugin_row_meta', array( $this, 'row_meta' ), 10, 2 );
	}

	/**
	 * Reads a build/<entry>/index.asset.php file written by @wordpress/scripts.
	 *
	 * @param string $entry Entry folder, "admin" or "frontend".
	 * @return array{dependencies: string[], version: string}
	 */
	private static function asset( $entry ) {
		$file = MDCWFB_PATH . 'build/' . $entry . '/index.asset.php';
		if ( file_exists( $file ) ) {
			$asset = require $file;
			if ( is_array( $asset ) ) {
				return $asset;
			}
		}
		return array(
			'dependencies' => array( 'react', 'react-dom', 'wp-element', 'wp-i18n' ),
			'version'      => MDCWFB_VERSION,
		);
	}

	/**
	 * Registers the public script and style. They are enqueued only where a form is printed.
	 */
	public function register_assets() {
		$asset = self::asset( 'frontend' );

		wp_register_script(
			'mdcwfb-frontend',
			MDCWFB_URL . 'build/frontend/index.js',
			$asset['dependencies'],
			$asset['version'],
			array(
				'in_footer' => true,
				'strategy'  => 'defer',
			)
		);
		wp_register_style( 'mdcwfb-frontend', MDCWFB_URL . 'build/frontend/style-index.css', array(), $asset['version'] );
		wp_style_add_data( 'mdcwfb-frontend', 'rtl', 'replace' );

		wp_localize_script(
			'mdcwfb-frontend',
			'MDCWFB',
			array(
				'ajaxUrl'     => admin_url( 'admin-ajax.php' ),
				'nonce'       => wp_create_nonce( 'mdcwfb_submit' ),
				'startOfWeek' => (int) get_option( 'start_of_week', 0 ),
				'locale'      => str_replace( '_', '-', determine_locale() ),
			)
		);
		wp_set_script_translations( 'mdcwfb-frontend', 'md-codeworks-form-builder' );
	}

	/**
	 * Enqueues the builder on the form edit screen and the shared admin style on the plugin's own screens.
	 *
	 * @param string $hook Current admin page hook.
	 */
	public function enqueue_admin_assets( $hook ) {
		$screen = get_current_screen();
		if ( ! $screen || CPT::POST_TYPE !== $screen->post_type ) {
			return;
		}

		$asset = self::asset( 'admin' );
		wp_register_style( 'mdcwfb-admin', MDCWFB_URL . 'build/admin/style-index.css', array( 'wp-components', 'mdcwfb-frontend' ), $asset['version'] );
		wp_style_add_data( 'mdcwfb-admin', 'rtl', 'replace' );
		wp_enqueue_style( 'mdcwfb-admin' );

		if ( ! in_array( $hook, array( 'post.php', 'post-new.php' ), true ) ) {
			return;
		}

		wp_enqueue_script( 'mdcwfb-admin', MDCWFB_URL . 'build/admin/index.js', $asset['dependencies'], $asset['version'], true );
		wp_localize_script(
			'mdcwfb-admin',
			'MDCWFBAdmin',
			array(
				'startOfWeek'    => (int) get_option( 'start_of_week', 0 ),
				'fieldTypes'     => Fields::types(),
				'recaptchaReady' => Settings::recaptcha_ready(),
				'settingsUrl'    => Settings::url(),
			)
		);
		wp_set_script_translations( 'mdcwfb-admin', 'md-codeworks-form-builder' );
	}

	/**
	 * Loads the Elementor widgets when Elementor is active. The shortcode works without Elementor.
	 */
	public function load_integrations() {
		if ( did_action( 'elementor/loaded' ) ) {
			require_once MDCWFB_PATH . 'includes/integrations/class-elementor.php';
			Integrations\Elementor::init();
		}
	}

	/**
	 * Adds "Forms" and "Settings" links on the Plugins screen.
	 *
	 * @param string[] $links Existing links.
	 * @return string[]
	 */
	public function action_links( $links ) {
		$extra = array(
			sprintf( '<a href="%s">%s</a>', esc_url( admin_url( 'edit.php?post_type=' . CPT::POST_TYPE ) ), esc_html__( 'Forms', 'md-codeworks-form-builder' ) ),
			sprintf( '<a href="%s">%s</a>', esc_url( Settings::url() ), esc_html__( 'Settings', 'md-codeworks-form-builder' ) ),
		);
		return array_merge( $extra, $links );
	}

	/**
	 * Adds a donate link under the plugin description.
	 *
	 * @param string[] $meta Row meta.
	 * @param string   $file Plugin file.
	 * @return string[]
	 */
	public function row_meta( $meta, $file ) {
		if ( MDCWFB_BASENAME === $file ) {
			$meta[] = sprintf(
				'<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>',
				esc_url( 'https://paypal.me/MDelMoro' ),
				esc_html__( 'Donate', 'md-codeworks-form-builder' )
			);
		}
		return $meta;
	}
}
