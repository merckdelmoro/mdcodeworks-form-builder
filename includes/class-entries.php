<?php
/**
 * Saved entries: storage and the admin screens to list, read, edit, export and delete them.
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Entries.
 */
class Entries {

	const PAGE     = 'mdcwfb-entries';
	const PER_PAGE = 20;

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( 'admin_menu', array( __CLASS__, 'admin_menu' ) );
		add_action( 'admin_post_mdcwfb_delete_entry', array( __CLASS__, 'handle_delete' ) );
		add_action( 'admin_post_mdcwfb_update_entry', array( __CLASS__, 'handle_update' ) );
		add_action( 'admin_post_mdcwfb_export_entries', array( __CLASS__, 'handle_export' ) );
		add_action( 'before_delete_post', array( __CLASS__, 'delete_for_form' ), 10, 2 );
	}

	/**
	 * Capability needed to read and manage entries. Filterable.
	 *
	 * @return string
	 */
	public static function capability() {
		/**
		 * Filters the capability needed to read, edit, export and delete form entries.
		 *
		 * @param string $capability Default "manage_options".
		 */
		return (string) apply_filters( 'mdcwfb_entries_capability', 'manage_options' );
	}

	/**
	 * URL of the entries screen.
	 *
	 * @param array $args Query args.
	 * @return string
	 */
	public static function url( $args = array() ) {
		return add_query_arg(
			array_merge(
				array(
					'post_type' => CPT::POST_TYPE,
					'page'      => self::PAGE,
				),
				$args
			),
			admin_url( 'edit.php' )
		);
	}

	/**
	 * Saves a new entry.
	 *
	 * @param int   $form_id Form ID.
	 * @param array $values  Sanitized values.
	 * @param array $files   Stored file records.
	 * @return int Entry ID, 0 on failure.
	 */
	public static function insert( $form_id, $values, $files = array() ) {
		global $wpdb;
		$store_ip = (bool) Settings::get( 'store_ip' );
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery -- Custom table owned by the plugin.
		$ok = $wpdb->insert(
			Installer::table(),
			array(
				'form_id'    => absint( $form_id ),
				'form_title' => sanitize_text_field( get_the_title( $form_id ) ),
				'entry_data' => wp_json_encode( $values ),
				'files'      => wp_json_encode( $files ),
				'status'     => 'unread',
				'user_ip'    => $store_ip && isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '',
				'user_agent' => $store_ip && isset( $_SERVER['HTTP_USER_AGENT'] ) ? substr( sanitize_text_field( wp_unslash( $_SERVER['HTTP_USER_AGENT'] ) ), 0, 500 ) : '',
				'created_at' => current_time( 'mysql' ),
			),
			array( '%d', '%s', '%s', '%s', '%s', '%s', '%s', '%s' )
		);
		return $ok ? (int) $wpdb->insert_id : 0;
	}

	/**
	 * One entry.
	 *
	 * @param int $entry_id Entry ID.
	 * @return object|null
	 */
	public static function get( $entry_id ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin; entries change often.
		return $wpdb->get_row( $wpdb->prepare( 'SELECT * FROM %i WHERE id = %d', Installer::table(), $entry_id ) );
	}

	/**
	 * Deletes the entries and files of a form when the form is deleted permanently.
	 *
	 * @param int      $post_id Post ID.
	 * @param \WP_Post $post    Post.
	 */
	public static function delete_for_form( $post_id, $post ) {
		if ( ! $post || CPT::POST_TYPE !== $post->post_type || ! Installer::table_exists() ) {
			return;
		}
		global $wpdb;
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin.
		$rows = $wpdb->get_col( $wpdb->prepare( 'SELECT files FROM %i WHERE form_id = %d', Installer::table(), $post_id ) );
		foreach ( $rows as $files ) {
			Uploads::delete_for_entry( $files );
		}
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin.
		$wpdb->delete( Installer::table(), array( 'form_id' => (int) $post_id ), array( '%d' ) );
	}

	/**
	 * Adds Entries under the Forms menu, with an unread count.
	 */
	public static function admin_menu() {
		$label  = __( 'Entries', 'md-codeworks-form-builder' );
		$unread = self::unread_count();
		if ( $unread ) {
			$label .= sprintf( ' <span class="awaiting-mod count-%1$d"><span class="pending-count">%2$s</span></span>', $unread, number_format_i18n( $unread ) );
		}
		add_submenu_page( 'edit.php?post_type=' . CPT::POST_TYPE, __( 'Entries', 'md-codeworks-form-builder' ), $label, self::capability(), self::PAGE, array( __CLASS__, 'render_page' ) );
	}

	/**
	 * Number of unread entries (cached for a minute).
	 *
	 * @return int
	 */
	private static function unread_count() {
		if ( ! current_user_can( self::capability() ) || get_option( Installer::DB_OPTION ) !== MDCWFB_DB_VERSION ) {
			return 0;
		}
		$count = wp_cache_get( 'unread', 'mdcwfb' );
		if ( false === $count ) {
			global $wpdb;
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery -- Custom table owned by the plugin; cached below.
			$count = (int) $wpdb->get_var( $wpdb->prepare( 'SELECT COUNT(*) FROM %i WHERE status = %s', Installer::table(), 'unread' ) );
			wp_cache_set( 'unread', $count, 'mdcwfb', MINUTE_IN_SECONDS );
		}
		return (int) $count;
	}

	/**
	 * Router for the entries screen.
	 */
	public static function render_page() {
		if ( ! current_user_can( self::capability() ) ) {
			wp_die( esc_html__( 'You are not allowed to view entries.', 'md-codeworks-form-builder' ) );
		}
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- Read-only screen navigation.
		$view     = isset( $_GET['view'] ) ? sanitize_key( $_GET['view'] ) : '';
		$entry_id = isset( $_GET['entry_id'] ) ? absint( $_GET['entry_id'] ) : 0;
		// phpcs:enable WordPress.Security.NonceVerification.Recommended

		echo '<div class="wrap mdcwfb-wrap">';
		if ( $entry_id && in_array( $view, array( 'entry', 'edit' ), true ) ) {
			$entry = self::get( $entry_id );
			if ( ! $entry ) {
				self::header( __( 'Entry not found', 'md-codeworks-form-builder' ), self::url() );
				echo '<div class="mdcwfb-card mdcwfb-empty-state"><p>' . esc_html__( 'This entry no longer exists.', 'md-codeworks-form-builder' ) . '</p></div>';
			} elseif ( 'edit' === $view ) {
				self::render_edit( $entry );
			} else {
				self::render_entry( $entry );
			}
		} else {
			self::render_list();
		}
		echo '</div>';
	}

	/**
	 * Screen header with an optional back link.
	 *
	 * @param string $title Title.
	 * @param string $back  Back URL.
	 * @param string $extra Extra HTML (already escaped) placed on the right.
	 */
	private static function header( $title, $back = '', $extra = '' ) {
		echo '<div class="mdcwfb-page-header"><div>';
		if ( $back ) {
			echo '<a class="mdcwfb-back" href="' . esc_url( $back ) . '"><span class="dashicons dashicons-arrow-left-alt2" aria-hidden="true"></span>' . esc_html__( 'All entries', 'md-codeworks-form-builder' ) . '</a>';
		}
		echo '<h1 class="mdcwfb-title">' . esc_html( $title ) . '</h1></div>';
		if ( $extra ) {
			echo '<div class="mdcwfb-page-actions">' . wp_kses_post( $extra ) . '</div>';
		}
		echo '</div><hr class="wp-header-end">';
		self::notices();
	}

	/**
	 * Notices after redirects.
	 */
	private static function notices() {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Only selects a fixed message.
		$done     = isset( $_GET['mdcwfb_done'] ) ? sanitize_key( $_GET['mdcwfb_done'] ) : '';
		$messages = array(
			'deleted' => __( 'Entry deleted.', 'md-codeworks-form-builder' ),
			'updated' => __( 'Entry updated.', 'md-codeworks-form-builder' ),
		);
		if ( isset( $messages[ $done ] ) ) {
			echo '<div class="notice notice-success is-dismissible"><p>' . esc_html( $messages[ $done ] ) . '</p></div>';
		}
	}

	/**
	 * Form fields that hold a value, in builder order (file fields excluded).
	 *
	 * @param array $config Form configuration.
	 * @return array[]
	 */
	public static function value_fields( $config ) {
		$fields = array();
		foreach ( $config['steps'] ?? array() as $step ) {
			foreach ( $step['fields'] ?? array() as $field ) {
				if ( 'file' !== ( $field['type'] ?? '' ) && ! empty( $field['name'] ) ) {
					$fields[] = $field;
				}
			}
		}
		return $fields;
	}

	/**
	 * Short text for a table cell.
	 *
	 * @param array $field Field.
	 * @param mixed $value Value.
	 * @return string
	 */
	private static function excerpt( $field, $value ) {
		$text = preg_replace( '/\s+/', ' ', wp_strip_all_tags( Fields::display_value( $field, $value ) ) );
		return mb_strlen( $text ) > 60 ? mb_substr( $text, 0, 60 ) . '…' : $text;
	}

	/**
	 * Entries list for one form.
	 */
	private static function render_list() {
		global $wpdb;
		$forms = get_posts(
			array(
				'post_type'      => CPT::POST_TYPE,
				'post_status'    => array( 'publish', 'draft', 'private' ),
				'posts_per_page' => 200,
				'orderby'        => 'title',
				'order'          => 'ASC',
				'no_found_rows'  => true,
			)
		);

		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- Read-only filters.
		$form_id = isset( $_GET['form_id'] ) ? absint( $_GET['form_id'] ) : 0;
		$paged   = isset( $_GET['paged'] ) ? max( 1, absint( $_GET['paged'] ) ) : 1;
		$search  = isset( $_GET['s'] ) ? sanitize_text_field( wp_unslash( $_GET['s'] ) ) : '';
		// phpcs:enable WordPress.Security.NonceVerification.Recommended
		if ( ! $form_id && $forms ) {
			$form_id = (int) $forms[0]->ID;
		}

		$export = '';
		if ( $form_id ) {
			$export_url = wp_nonce_url(
				add_query_arg(
					array(
						'action'  => 'mdcwfb_export_entries',
						'form_id' => $form_id,
					),
					admin_url( 'admin-post.php' )
				),
				'mdcwfb_export_' . $form_id
			);
			$export     = '<a class="button" href="' . esc_url( $export_url ) . '"><span class="dashicons dashicons-download" aria-hidden="true"></span> ' . esc_html__( 'Export CSV', 'md-codeworks-form-builder' ) . '</a>';
		}
		self::header( __( 'Entries', 'md-codeworks-form-builder' ), '', $export );

		if ( ! $forms ) {
			echo '<div class="mdcwfb-card mdcwfb-empty-state"><span class="dashicons dashicons-feedback" aria-hidden="true"></span><h2>' . esc_html__( 'No forms yet', 'md-codeworks-form-builder' ) . '</h2><p>' . esc_html__( 'Create a form, place it on a page, and its entries will appear here.', 'md-codeworks-form-builder' ) . '</p>';
			echo '<a class="button button-primary" href="' . esc_url( admin_url( 'post-new.php?post_type=' . CPT::POST_TYPE ) ) . '">' . esc_html__( 'Create a form', 'md-codeworks-form-builder' ) . '</a></div>';
			return;
		}

		// Toolbar: form picker and search.
		echo '<form method="get" class="mdcwfb-toolbar">';
		echo '<input type="hidden" name="post_type" value="' . esc_attr( CPT::POST_TYPE ) . '"><input type="hidden" name="page" value="' . esc_attr( self::PAGE ) . '">';
		echo '<label class="screen-reader-text" for="mdcwfb-form-filter">' . esc_html__( 'Form', 'md-codeworks-form-builder' ) . '</label><select id="mdcwfb-form-filter" name="form_id">';
		foreach ( $forms as $form ) {
			/* translators: %d: form ID. */
			$title = $form->post_title ? $form->post_title : sprintf( __( 'Form #%d', 'md-codeworks-form-builder' ), $form->ID );
			echo '<option value="' . esc_attr( $form->ID ) . '"' . selected( $form_id, $form->ID, false ) . '>' . esc_html( $title ) . '</option>';
		}
		echo '</select>';
		echo '<label class="screen-reader-text" for="mdcwfb-search">' . esc_html__( 'Search entries', 'md-codeworks-form-builder' ) . '</label><input type="search" id="mdcwfb-search" name="s" value="' . esc_attr( $search ) . '" placeholder="' . esc_attr__( 'Search entries…', 'md-codeworks-form-builder' ) . '">';
		submit_button( __( 'Filter', 'md-codeworks-form-builder' ), 'secondary', '', false );
		echo '</form>';

		$table  = Installer::table();
		$offset = ( $paged - 1 ) * self::PER_PAGE;
		if ( '' !== $search ) {
			$like = '%' . $wpdb->esc_like( $search ) . '%';
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin.
			$total = (int) $wpdb->get_var( $wpdb->prepare( 'SELECT COUNT(*) FROM %i WHERE form_id = %d AND entry_data LIKE %s', $table, $form_id, $like ) );
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin.
			$entries = $wpdb->get_results( $wpdb->prepare( 'SELECT * FROM %i WHERE form_id = %d AND entry_data LIKE %s ORDER BY id DESC LIMIT %d OFFSET %d', $table, $form_id, $like, self::PER_PAGE, $offset ) );
		} else {
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin.
			$total = (int) $wpdb->get_var( $wpdb->prepare( 'SELECT COUNT(*) FROM %i WHERE form_id = %d', $table, $form_id ) );
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin.
			$entries = $wpdb->get_results( $wpdb->prepare( 'SELECT * FROM %i WHERE form_id = %d ORDER BY id DESC LIMIT %d OFFSET %d', $table, $form_id, self::PER_PAGE, $offset ) );
		}

		$columns = array_slice( self::value_fields( CPT::get_config( $form_id ) ), 0, 4 );

		echo '<div class="mdcwfb-card mdcwfb-card--flush">';
		echo '<div class="mdcwfb-card-head"><strong>';
		/* translators: %s: number of entries. */
		echo esc_html( sprintf( _n( '%s entry', '%s entries', $total, 'md-codeworks-form-builder' ), number_format_i18n( $total ) ) );
		echo '</strong></div>';

		if ( ! $entries ) {
			echo '<div class="mdcwfb-empty-state"><span class="dashicons dashicons-email-alt" aria-hidden="true"></span><h2>' . esc_html( '' !== $search ? __( 'No matching entries', 'md-codeworks-form-builder' ) : __( 'No entries yet', 'md-codeworks-form-builder' ) ) . '</h2>';
			echo '<p>' . esc_html__( 'Entries appear here as soon as visitors send this form.', 'md-codeworks-form-builder' ) . '</p></div></div>';
			return;
		}

		echo '<table class="mdcwfb-table"><thead><tr><th scope="col" class="mdcwfb-col-id">#</th>';
		foreach ( $columns as $column ) {
			echo '<th scope="col">' . esc_html( $column['label'] ? $column['label'] : $column['name'] ) . '</th>';
		}
		echo '<th scope="col">' . esc_html__( 'Submitted', 'md-codeworks-form-builder' ) . '</th><th scope="col" class="mdcwfb-col-actions"><span class="screen-reader-text">' . esc_html__( 'Actions', 'md-codeworks-form-builder' ) . '</span></th></tr></thead><tbody>';

		foreach ( $entries as $entry ) {
			$data     = json_decode( (string) $entry->entry_data, true );
			$data     = is_array( $data ) ? $data : array();
			$view_url = self::url(
				array(
					'view'     => 'entry',
					'entry_id' => (int) $entry->id,
				)
			);
			$unread   = 'unread' === $entry->status;
			echo '<tr class="' . ( $unread ? 'is-unread' : '' ) . '"><td class="mdcwfb-col-id"><a href="' . esc_url( $view_url ) . '">' . ( $unread ? '<span class="mdcwfb-dot" title="' . esc_attr__( 'Unread', 'md-codeworks-form-builder' ) . '"></span>' : '' ) . esc_html( $entry->id ) . '</a></td>';
			foreach ( $columns as $column ) {
				echo '<td>' . esc_html( self::excerpt( $column, $data[ $column['name'] ] ?? '' ) ) . '</td>';
			}
			echo '<td class="mdcwfb-muted">' . esc_html( mysql2date( get_option( 'date_format' ) . ' ' . get_option( 'time_format' ), $entry->created_at ) ) . '</td>';
			echo '<td class="mdcwfb-col-actions"><a class="button button-small" href="' . esc_url( $view_url ) . '">' . esc_html__( 'Open', 'md-codeworks-form-builder' ) . '</a></td></tr>';
		}
		echo '</tbody></table>';

		$pages = (int) ceil( $total / self::PER_PAGE );
		if ( $pages > 1 ) {
			$links = paginate_links(
				array(
					'base'      => add_query_arg( 'paged', '%#%' ),
					'format'    => '',
					'current'   => $paged,
					'total'     => $pages,
					'prev_text' => '&lsaquo;',
					'next_text' => '&rsaquo;',
				)
			);
			echo '<div class="mdcwfb-pagination">' . wp_kses_post( $links ) . '</div>';
		}
		echo '</div>';
	}

	/**
	 * Single entry, read only. Opening it marks it as read.
	 *
	 * @param object $entry Entry row.
	 */
	private static function render_entry( $entry ) {
		global $wpdb;
		if ( 'unread' === $entry->status ) {
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin.
			$wpdb->update( Installer::table(), array( 'status' => 'read' ), array( 'id' => (int) $entry->id ), array( '%s' ), array( '%d' ) );
			wp_cache_delete( 'unread', 'mdcwfb' );
		}

		$data   = json_decode( (string) $entry->entry_data, true );
		$data   = is_array( $data ) ? $data : array();
		$files  = json_decode( (string) $entry->files, true );
		$files  = is_array( $files ) ? $files : array();
		$fields = self::value_fields( CPT::get_config( (int) $entry->form_id ) );
		$known  = array();

		$edit_url   = self::url(
			array(
				'view'     => 'edit',
				'entry_id' => (int) $entry->id,
			)
		);
		$delete_url = wp_nonce_url(
			add_query_arg(
				array(
					'action'   => 'mdcwfb_delete_entry',
					'entry_id' => (int) $entry->id,
				),
				admin_url( 'admin-post.php' )
			),
			'mdcwfb_delete_entry_' . (int) $entry->id
		);
		$actions    = '<a class="button" href="' . esc_url( $edit_url ) . '">' . esc_html__( 'Edit', 'md-codeworks-form-builder' ) . '</a> '
			. '<a class="button mdcwfb-button-danger" data-mdcwfb-confirm="' . esc_attr__( 'Delete this entry and its files permanently?', 'md-codeworks-form-builder' ) . '" href="' . esc_url( $delete_url ) . '">' . esc_html__( 'Delete', 'md-codeworks-form-builder' ) . '</a>';

		/* translators: %d: entry ID. */
		self::header( sprintf( __( 'Entry #%d', 'md-codeworks-form-builder' ), (int) $entry->id ), self::url( array( 'form_id' => (int) $entry->form_id ) ), $actions );

		echo '<div class="mdcwfb-entry-layout"><div class="mdcwfb-card"><dl class="mdcwfb-entry-values">';
		foreach ( $fields as $field ) {
			$known[ $field['name'] ] = true;
			if ( ! array_key_exists( $field['name'], $data ) ) {
				continue;
			}
			$value = Fields::display_value( $field, $data[ $field['name'] ] );
			echo '<div class="mdcwfb-entry-row"><dt>' . esc_html( $field['label'] ? $field['label'] : $field['name'] ) . '</dt><dd>' . ( '' === $value ? '<span class="mdcwfb-muted">—</span>' : nl2br( esc_html( $value ) ) ) . '</dd></div>';
		}
		// Values of fields that were removed from the form since.
		foreach ( $data as $key => $value ) {
			if ( isset( $known[ $key ] ) ) {
				continue;
			}
			$text = is_array( $value ) ? wp_json_encode( $value ) : (string) $value;
			echo '<div class="mdcwfb-entry-row"><dt>' . esc_html( $key ) . '</dt><dd>' . nl2br( esc_html( $text ) ) . '</dd></div>';
		}
		if ( $files ) {
			echo '<div class="mdcwfb-entry-row"><dt>' . esc_html__( 'Files', 'md-codeworks-form-builder' ) . '</dt><dd><ul class="mdcwfb-file-links">';
			foreach ( $files as $index => $file ) {
				$name = is_array( $file ) ? ( $file['name'] ?? '' ) : '';
				echo '<li><span class="dashicons dashicons-media-default" aria-hidden="true"></span><a href="' . esc_url( Uploads::download_url( (int) $entry->id, (int) $index ) ) . '">' . esc_html( $name ) . '</a></li>';
			}
			echo '</ul></dd></div>';
		}
		echo '</dl></div>';

		echo '<aside class="mdcwfb-card mdcwfb-entry-meta"><h2>' . esc_html__( 'Details', 'md-codeworks-form-builder' ) . '</h2><dl>';
		echo '<dt>' . esc_html__( 'Form', 'md-codeworks-form-builder' ) . '</dt><dd>' . esc_html( $entry->form_title ) . '</dd>';
		echo '<dt>' . esc_html__( 'Submitted', 'md-codeworks-form-builder' ) . '</dt><dd>' . esc_html( mysql2date( get_option( 'date_format' ) . ' ' . get_option( 'time_format' ), $entry->created_at ) ) . '</dd>';
		if ( $entry->updated_at ) {
			echo '<dt>' . esc_html__( 'Last edited', 'md-codeworks-form-builder' ) . '</dt><dd>' . esc_html( mysql2date( get_option( 'date_format' ) . ' ' . get_option( 'time_format' ), $entry->updated_at ) ) . '</dd>';
		}
		if ( $entry->user_ip ) {
			echo '<dt>' . esc_html__( 'IP address', 'md-codeworks-form-builder' ) . '</dt><dd>' . esc_html( $entry->user_ip ) . '</dd>';
		}
		echo '</dl></aside></div>';
	}

	/**
	 * Edit form for an entry's text values.
	 *
	 * @param object $entry Entry row.
	 */
	private static function render_edit( $entry ) {
		$data = json_decode( (string) $entry->entry_data, true );
		$data = is_array( $data ) ? $data : array();
		$back = self::url(
			array(
				'view'     => 'entry',
				'entry_id' => (int) $entry->id,
			)
		);
		/* translators: %d: entry ID. */
		self::header( sprintf( __( 'Edit entry #%d', 'md-codeworks-form-builder' ), (int) $entry->id ), $back );

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" class="mdcwfb-card mdcwfb-edit-entry">';
		wp_nonce_field( 'mdcwfb_update_entry_' . (int) $entry->id );
		echo '<input type="hidden" name="action" value="mdcwfb_update_entry"><input type="hidden" name="entry_id" value="' . esc_attr( $entry->id ) . '">';
		foreach ( $data as $key => $value ) {
			$id = 'mdcwfb-edit-' . sanitize_key( $key );
			echo '<div class="mdcwfb-edit-row"><label for="' . esc_attr( $id ) . '">' . esc_html( $key ) . '</label>';
			if ( is_array( $value ) ) {
				echo '<textarea id="' . esc_attr( $id ) . '" rows="4" class="large-text code" readonly>' . esc_textarea( (string) wp_json_encode( $value, JSON_PRETTY_PRINT ) ) . '</textarea><p class="description">' . esc_html__( 'Lists and repeater rows cannot be edited here.', 'md-codeworks-form-builder' ) . '</p>';
			} else {
				echo '<textarea id="' . esc_attr( $id ) . '" name="entry_data[' . esc_attr( $key ) . ']" rows="2" class="large-text">' . esc_textarea( (string) $value ) . '</textarea>';
			}
			echo '</div>';
		}
		submit_button( __( 'Save changes', 'md-codeworks-form-builder' ) );
		echo '</form>';
	}

	/**
	 * Saves an edited entry. Only scalar values are changed; lists stay as they are.
	 */
	public static function handle_update() {
		$entry_id = isset( $_POST['entry_id'] ) ? absint( $_POST['entry_id'] ) : 0;
		check_admin_referer( 'mdcwfb_update_entry_' . $entry_id );
		if ( ! current_user_can( self::capability() ) ) {
			wp_die( esc_html__( 'You are not allowed to edit entries.', 'md-codeworks-form-builder' ), 403 );
		}
		$entry = self::get( $entry_id );
		if ( ! $entry ) {
			wp_die( esc_html__( 'Entry not found.', 'md-codeworks-form-builder' ), 404 );
		}
		$data = json_decode( (string) $entry->entry_data, true );
		$data = is_array( $data ) ? $data : array();
		// phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Each value is sanitized in the loop.
		$posted = isset( $_POST['entry_data'] ) && is_array( $_POST['entry_data'] ) ? wp_unslash( $_POST['entry_data'] ) : array();
		foreach ( $posted as $key => $value ) {
			$key = sanitize_key( $key );
			if ( array_key_exists( $key, $data ) && ! is_array( $data[ $key ] ) && is_scalar( $value ) ) {
				$data[ $key ] = sanitize_textarea_field( (string) $value );
			}
		}
		global $wpdb;
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin.
		$wpdb->update(
			Installer::table(),
			array(
				'entry_data' => wp_json_encode( $data ),
				'updated_at' => current_time( 'mysql' ),
			),
			array( 'id' => $entry_id ),
			array( '%s', '%s' ),
			array( '%d' )
		);
		wp_safe_redirect(
			self::url(
				array(
					'view'        => 'entry',
					'entry_id'    => $entry_id,
					'mdcwfb_done' => 'updated',
				)
			)
		);
		exit;
	}

	/**
	 * Deletes an entry and its files.
	 */
	public static function handle_delete() {
		$entry_id = isset( $_GET['entry_id'] ) ? absint( $_GET['entry_id'] ) : 0;
		check_admin_referer( 'mdcwfb_delete_entry_' . $entry_id );
		if ( ! current_user_can( self::capability() ) ) {
			wp_die( esc_html__( 'You are not allowed to delete entries.', 'md-codeworks-form-builder' ), 403 );
		}
		$entry   = self::get( $entry_id );
		$form_id = $entry ? (int) $entry->form_id : 0;
		if ( $entry ) {
			Uploads::delete_for_entry( $entry->files );
			global $wpdb;
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin.
			$wpdb->delete( Installer::table(), array( 'id' => $entry_id ), array( '%d' ) );
			wp_cache_delete( 'unread', 'mdcwfb' );
		}
		wp_safe_redirect(
			self::url(
				array(
					'form_id'     => $form_id,
					'mdcwfb_done' => 'deleted',
				)
			)
		);
		exit;
	}

	/**
	 * Downloads all entries of a form as CSV.
	 */
	public static function handle_export() {
		$form_id = isset( $_GET['form_id'] ) ? absint( $_GET['form_id'] ) : 0;
		check_admin_referer( 'mdcwfb_export_' . $form_id );
		if ( ! current_user_can( self::capability() ) ) {
			wp_die( esc_html__( 'You are not allowed to export entries.', 'md-codeworks-form-builder' ), 403 );
		}
		global $wpdb;
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Custom table owned by the plugin.
		$entries = $wpdb->get_results( $wpdb->prepare( 'SELECT * FROM %i WHERE form_id = %d ORDER BY id ASC', Installer::table(), $form_id ) );
		$fields  = self::value_fields( CPT::get_config( $form_id ) );

		$filename = sanitize_file_name( sanitize_title( get_the_title( $form_id ) ) . '-entries-' . gmdate( 'Y-m-d' ) . '.csv' );
		nocache_headers();
		header( 'Content-Type: text/csv; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename="' . $filename . '"' );

		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fopen -- Writes the CSV download to the response.
		$out = fopen( 'php://output', 'w' );
		fwrite( $out, "\xEF\xBB\xBF" ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fwrite -- UTF-8 byte order mark for spreadsheet apps.
		$head = array( 'ID' );
		foreach ( $fields as $field ) {
			$head[] = $field['label'] ? $field['label'] : $field['name'];
		}
		$head[] = __( 'Submitted', 'md-codeworks-form-builder' );
		fputcsv( $out, array_map( array( __CLASS__, 'csv_cell' ), $head ), ',', '"', '' );
		foreach ( $entries as $entry ) {
			$data = json_decode( (string) $entry->entry_data, true );
			$data = is_array( $data ) ? $data : array();
			$row  = array( (string) $entry->id );
			foreach ( $fields as $field ) {
				$row[] = Fields::display_value( $field, $data[ $field['name'] ] ?? '' );
			}
			$row[] = (string) $entry->created_at;
			fputcsv( $out, array_map( array( __CLASS__, 'csv_cell' ), $row ), ',', '"', '' );
		}
		fclose( $out ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fclose -- Closes the response stream.
		exit;
	}

	/**
	 * Neutralizes spreadsheet formulas in a CSV cell (CSV injection).
	 *
	 * @param string $value Cell.
	 * @return string
	 */
	public static function csv_cell( $value ) {
		$value = (string) $value;
		return ( '' !== $value && in_array( $value[0], array( '=', '+', '-', '@', "\t", "\r" ), true ) ) ? "'" . $value : $value;
	}
}
