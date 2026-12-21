<?php
/**
 * Runs when the plugin is deleted from the Plugins screen.
 *
 * Data is removed only when "Delete all forms, entries and uploaded files when the plugin is
 * deleted" is on (MD Forms › Settings). On multisite, each site follows its own setting.
 *
 * @package MDCodeworks_Form_Builder
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

/**
 * Deletes a folder and its files.
 *
 * @param string $dir Folder.
 */
function mdcwfb_uninstall_remove_dir( $dir ) {
	global $wp_filesystem;
	if ( ! is_dir( $dir ) ) {
		return;
	}
	require_once ABSPATH . 'wp-admin/includes/file.php';
	if ( WP_Filesystem() && $wp_filesystem ) {
		$wp_filesystem->delete( $dir, true );
	}
}

/**
 * Removes the plugin's data on the current site, if its setting says so.
 */
function mdcwfb_uninstall_site() {
	global $wpdb;
	$settings = get_option( 'mdcwfb_settings', array() );
	if ( ! is_array( $settings ) || empty( $settings['remove_data'] ) ) {
		return;
	}

	// Every status by name: 'any' would leave out forms in the Trash.
	$form_ids = get_posts(
		array(
			'post_type'      => 'mdcwfb_form',
			'post_status'    => array_values( get_post_stati() ),
			'posts_per_page' => -1,
			'fields'         => 'ids',
		)
	);
	foreach ( $form_ids as $form_id ) {
		wp_delete_post( (int) $form_id, true );
	}

	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.DirectDatabaseQuery.SchemaChange -- Dropping the plugin's own table on uninstall.
	$wpdb->query( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', $wpdb->prefix . 'mdcwfb_entries' ) );

	$uploads = wp_upload_dir( null, false );
	mdcwfb_uninstall_remove_dir( trailingslashit( $uploads['basedir'] ) . 'mdcwfb-private' );

	delete_option( 'mdcwfb_settings' );
	delete_option( 'mdcwfb_db_version' );
	delete_option( 'mdcwfb_legacy_imported' );
	delete_option( 'mdcwfb_recaptcha_moved' );
}

if ( is_multisite() ) {
	$mdcwfb_sites = get_sites(
		array(
			'fields' => 'ids',
			'number' => 0,
		)
	);
	foreach ( $mdcwfb_sites as $mdcwfb_site ) {
		switch_to_blog( (int) $mdcwfb_site );
		mdcwfb_uninstall_site();
		restore_current_blog();
	}
} else {
	mdcwfb_uninstall_site();
}
