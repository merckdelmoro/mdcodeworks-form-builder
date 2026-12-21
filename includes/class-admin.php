<?php
/**
 * Forms list columns, row actions and the small helper script used on the plugin's screens.
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Admin list tweaks.
 */
class Admin {

	/**
	 * Hooks.
	 */
	public static function init() {
		add_filter( 'manage_' . CPT::POST_TYPE . '_posts_columns', array( __CLASS__, 'columns' ) );
		add_action( 'manage_' . CPT::POST_TYPE . '_posts_custom_column', array( __CLASS__, 'column_content' ), 10, 2 );
		add_filter( 'post_row_actions', array( __CLASS__, 'row_actions' ), 10, 2 );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue_ui' ) );
		add_filter( 'admin_body_class', array( __CLASS__, 'body_class' ) );
	}

	/**
	 * Adds a body class on the plugin's screens, used by the admin stylesheet.
	 *
	 * @param string $classes Classes.
	 * @return string
	 */
	public static function body_class( $classes ) {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( $screen && CPT::POST_TYPE === $screen->post_type ) {
			$classes .= ' mdcwfb-screen';
		}
		return $classes;
	}

	/**
	 * Copy buttons and delete confirmations on the plugin's screens.
	 */
	public static function enqueue_ui() {
		$screen = get_current_screen();
		if ( ! $screen || CPT::POST_TYPE !== $screen->post_type ) {
			return;
		}
		wp_enqueue_script( 'mdcwfb-admin-ui', MDCWFB_URL . 'assets/js/admin-ui.js', array( 'wp-i18n' ), MDCWFB_VERSION, true );
		wp_set_script_translations( 'mdcwfb-admin-ui', 'md-codeworks-form-builder' );
	}

	/**
	 * Adds the shortcode and entries columns.
	 *
	 * @param string[] $columns Columns.
	 * @return string[]
	 */
	public static function columns( $columns ) {
		$date = $columns['date'] ?? null;
		unset( $columns['date'] );
		$columns['mdcwfb_shortcode'] = __( 'Shortcode', 'md-codeworks-form-builder' );
		$columns['mdcwfb_fields']    = __( 'Fields', 'md-codeworks-form-builder' );
		$columns['mdcwfb_entries']   = __( 'Entries', 'md-codeworks-form-builder' );
		if ( $date ) {
			$columns['date'] = $date;
		}
		return $columns;
	}

	/**
	 * Prints a column.
	 *
	 * @param string $column  Column.
	 * @param int    $post_id Form ID.
	 */
	public static function column_content( $column, $post_id ) {
		if ( 'mdcwfb_shortcode' === $column ) {
			$code = Shortcode::example( $post_id );
			echo '<span class="mdcwfb-code"><code>' . esc_html( $code ) . '</code><button type="button" class="button-link mdcwfb-copy" data-mdcwfb-copy="' . esc_attr( $code ) . '"><span class="dashicons dashicons-admin-page" aria-hidden="true"></span><span class="screen-reader-text">' . esc_html__( 'Copy shortcode', 'md-codeworks-form-builder' ) . '</span></button></span>';
		} elseif ( 'mdcwfb_fields' === $column ) {
			$count = 0;
			foreach ( CPT::get_config( $post_id )['steps'] as $step ) {
				$count += count( $step['fields'] );
			}
			echo esc_html( number_format_i18n( $count ) );
		} elseif ( 'mdcwfb_entries' === $column ) {
			$count = self::entry_count( $post_id );
			if ( current_user_can( Entries::capability() ) ) {
				echo '<a href="' . esc_url( Entries::url( array( 'form_id' => $post_id ) ) ) . '">' . esc_html( number_format_i18n( $count ) ) . '</a>';
			} else {
				echo esc_html( number_format_i18n( $count ) );
			}
		}
	}

	/**
	 * Entries of one form (cached per request).
	 *
	 * @param int $form_id Form ID.
	 * @return int
	 */
	private static function entry_count( $form_id ) {
		static $counts = null;
		if ( null === $counts ) {
			$counts = array();
			if ( Installer::table_exists() ) {
				global $wpdb;
				// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin; one query per screen.
				$rows = $wpdb->get_results( $wpdb->prepare( 'SELECT form_id, COUNT(*) AS total FROM %i GROUP BY form_id', Installer::table() ) );
				foreach ( $rows as $row ) {
					$counts[ (int) $row->form_id ] = (int) $row->total;
				}
			}
		}
		return $counts[ (int) $form_id ] ?? 0;
	}

	/**
	 * Adds "Entries" to each form's row actions.
	 *
	 * @param string[] $actions Actions.
	 * @param \WP_Post $post    Post.
	 * @return string[]
	 */
	public static function row_actions( $actions, $post ) {
		if ( CPT::POST_TYPE === $post->post_type && current_user_can( Entries::capability() ) ) {
			$actions['mdcwfb_entries'] = sprintf( '<a href="%s">%s</a>', esc_url( Entries::url( array( 'form_id' => $post->ID ) ) ), esc_html__( 'Entries', 'md-codeworks-form-builder' ) );
		}
		return $actions;
	}
}
