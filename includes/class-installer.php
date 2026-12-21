<?php
/**
 * Database table, schema upgrades and the one-time import of data saved by the plugin's
 * earlier name ("Merck React Form Builder").
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Creates and upgrades the entries table.
 */
class Installer {

	const DB_OPTION     = 'mdcwfb_db_version';
	const LEGACY_OPTION = 'mdcwfb_legacy_imported';
	const KEYS_OPTION   = 'mdcwfb_recaptcha_moved';

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( 'admin_init', array( __CLASS__, 'maybe_upgrade' ) );
		add_action( 'admin_notices', array( __CLASS__, 'table_missing_notice' ) );
	}

	/**
	 * Full table name.
	 *
	 * @return string
	 */
	public static function table() {
		global $wpdb;
		return $wpdb->prefix . 'mdcwfb_entries';
	}

	/**
	 * Activation hook. On multisite network activation, installs on every site.
	 *
	 * @param bool $network_wide Whether the plugin is network activated.
	 */
	public static function activate( $network_wide = false ) {
		if ( is_multisite() && $network_wide ) {
			$sites = get_sites(
				array(
					'fields' => 'ids',
					'number' => 0,
				)
			);
			foreach ( $sites as $site_id ) {
				switch_to_blog( (int) $site_id );
				self::install();
				restore_current_blog();
			}
			return;
		}
		self::install();
	}

	/**
	 * Creates or updates the table. Stores the schema version only when the table really exists,
	 * so a failed attempt is retried on the next admin page load.
	 *
	 * @return bool Whether the table exists afterwards.
	 */
	public static function install() {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$table   = self::table();
		$charset = $wpdb->get_charset_collate();

		$sql = "CREATE TABLE {$table} (
			id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
			form_id BIGINT UNSIGNED NOT NULL,
			form_title VARCHAR(255) NOT NULL DEFAULT '',
			entry_data LONGTEXT NOT NULL,
			files LONGTEXT NULL,
			status VARCHAR(20) NOT NULL DEFAULT 'unread',
			user_ip VARCHAR(100) NULL,
			user_agent TEXT NULL,
			created_at DATETIME NOT NULL,
			updated_at DATETIME NULL,
			PRIMARY KEY  (id),
			KEY form_id (form_id),
			KEY created_at (created_at)
		) {$charset};";

		$suppress = $wpdb->suppress_errors( true );
		dbDelta( $sql );
		$wpdb->suppress_errors( $suppress );

		if ( ! self::table_exists() ) {
			return false;
		}

		update_option( self::DB_OPTION, MDCWFB_DB_VERSION, false );
		self::move_recaptcha_keys();
		self::import_legacy_data();
		Uploads::protect_directory();
		return true;
	}

	/**
	 * Whether the entries table exists.
	 *
	 * @return bool
	 */
	public static function table_exists() {
		global $wpdb;
		$table = self::table();
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Schema check on install; must not be cached.
		return $table === $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( $table ) ) );
	}

	/**
	 * Runs the installer again after an update or a failed activation.
	 */
	public static function maybe_upgrade() {
		if ( MDCWFB_DB_VERSION !== get_option( self::DB_OPTION ) ) {
			self::install();
		}
		self::move_recaptcha_keys();
	}

	/**
	 * One-time move of reCAPTCHA keys from single forms (and from the legacy plugin) into the plugin
	 * settings, where all forms share them. Runs before the legacy import, which drops per-form keys.
	 * The first form with both keys wins; per-form keys are then removed from every form.
	 */
	public static function move_recaptcha_keys() {
		if ( get_option( self::KEYS_OPTION ) ) {
			return;
		}

		$ids = get_posts(
			array(
				'post_type'   => array( CPT::POST_TYPE, 'merck_form' ),
				'post_status' => 'any',
				'numberposts' => -1,
				'fields'      => 'ids',
				'orderby'     => 'ID',
				'order'       => 'ASC',
			)
		);

		$found = null;
		foreach ( $ids as $id ) {
			foreach ( array( CPT::META_KEY, '_merck_rfb_config' ) as $meta_key ) {
				$config   = get_post_meta( $id, $meta_key, true );
				$settings = is_array( $config ) && isset( $config['settings'] ) && is_array( $config['settings'] ) ? $config['settings'] : array();
				$site     = sanitize_text_field( (string) ( $settings['recaptchaSiteKey'] ?? '' ) );
				$secret   = sanitize_text_field( (string) ( $settings['recaptchaSecretKey'] ?? '' ) );
				if ( ! $found && '' !== $site && '' !== $secret ) {
					$found = array( $site, $secret );
				}
				// Strip the keys from this plugin's forms; the legacy plugin's data is left untouched.
				if ( CPT::META_KEY === $meta_key && ( isset( $settings['recaptchaSiteKey'] ) || isset( $settings['recaptchaSecretKey'] ) ) ) {
					update_post_meta( $id, CPT::META_KEY, CPT::sanitize_config( $config ) );
				}
			}
		}

		if ( $found && ! Settings::recaptcha_ready() ) {
			$current                         = wp_parse_args( (array) get_option( Settings::OPTION, array() ), Settings::defaults() );
			$current['recaptcha_site_key']   = $found[0];
			$current['recaptcha_secret_key'] = $found[1];
			update_option( Settings::OPTION, $current );
		}

		update_option( self::KEYS_OPTION, $found ? 'moved' : 'none', false );
	}

	/**
	 * Admin notice shown while the table could not be created.
	 */
	public static function table_missing_notice() {
		if ( ! current_user_can( 'activate_plugins' ) || MDCWFB_DB_VERSION === get_option( self::DB_OPTION ) ) {
			return;
		}
		global $wpdb;
		printf(
			'<div class="notice notice-error"><p>%s %s</p></div>',
			esc_html__( 'MD Codeworks - Form Builder could not create its database table, so form entries cannot be saved. Please check that the database user may create tables.', 'md-codeworks-form-builder' ),
			$wpdb->last_error ? '<code>' . esc_html( $wpdb->last_error ) . '</code>' : ''
		);
	}

	/**
	 * One-time import of forms and entries saved under the plugin's earlier name, so sites that
	 * update keep their forms. Runs once; does nothing on new installs.
	 */
	private static function import_legacy_data() {
		if ( get_option( self::LEGACY_OPTION ) ) {
			return;
		}
		global $wpdb;

		// Forms: change the post type and copy the builder configuration to the new meta key.
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- One-time import.
		$legacy_ids = $wpdb->get_col( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_type = %s", 'merck_form' ) );
		foreach ( $legacy_ids as $post_id ) {
			$post_id = (int) $post_id;
			set_post_type( $post_id, CPT::POST_TYPE );
			$config = get_post_meta( $post_id, '_merck_rfb_config', true );
			if ( is_array( $config ) && ! metadata_exists( 'post', $post_id, CPT::META_KEY ) ) {
				update_post_meta( $post_id, CPT::META_KEY, CPT::sanitize_config( $config ) );
			}
		}

		// Entries: copy rows from the old table when the new one is still empty.
		$legacy_table = $wpdb->prefix . 'merck_rfb_entries';
		$table        = self::table();
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- One-time import.
		$has_legacy = $legacy_table === $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( $legacy_table ) ) );
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- One-time import.
		if ( $has_legacy && 0 === (int) $wpdb->get_var( $wpdb->prepare( 'SELECT COUNT(*) FROM %i', $table ) ) ) {
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- One-time import between the plugin's own tables.
			$wpdb->query(
				$wpdb->prepare(
					'INSERT INTO %i (form_id, form_title, entry_data, files, status, user_ip, user_agent, created_at, updated_at)
					SELECT form_id, form_title, entry_data, files, %s, user_ip, user_agent, created_at, updated_at FROM %i ORDER BY id ASC',
					$table,
					'read',
					$legacy_table
				)
			);
		}

		update_option( self::LEGACY_OPTION, ( $legacy_ids || $has_legacy ) ? 'imported' : 'none', false );
	}
}
