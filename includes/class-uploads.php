<?php
/**
 * Private storage for files sent with forms.
 *
 * Files are stored in wp-content/uploads/mdcwfb-private/ under random names. The folder gets an
 * .htaccess (Apache) and an index.php; on other servers the random names keep files unguessable.
 * Staff open files only through an admin download link that checks the user and a nonce.
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Upload handling.
 */
class Uploads {

	const DIR = 'mdcwfb-private';

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( 'admin_post_mdcwfb_download', array( __CLASS__, 'download' ) );
	}

	/**
	 * Absolute path of the private folder (no trailing slash).
	 *
	 * @return string
	 */
	public static function base_dir() {
		$uploads = wp_upload_dir( null, false );
		return untrailingslashit( $uploads['basedir'] ) . '/' . self::DIR;
	}

	/**
	 * Creates the private folder with its protection files.
	 *
	 * @return bool Whether the folder exists.
	 */
	public static function protect_directory() {
		$dir = self::base_dir();
		if ( ! wp_mkdir_p( $dir ) ) {
			return false;
		}
		global $wp_filesystem;
		if ( ! function_exists( 'WP_Filesystem' ) ) {
			require_once ABSPATH . 'wp-admin/includes/file.php';
		}
		if ( ! WP_Filesystem() || ! $wp_filesystem ) {
			return true;
		}
		$files = array(
			'.htaccess'  => "# MD Codeworks - Form Builder: files are served only through the admin.\n<IfModule mod_authz_core.c>\n\tRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n\tDeny from all\n</IfModule>\n",
			'index.php'  => "<?php\n// Silence is golden.\n",
			'index.html' => '',
		);
		foreach ( $files as $name => $contents ) {
			if ( ! $wp_filesystem->exists( $dir . '/' . $name ) ) {
				$wp_filesystem->put_contents( $dir . '/' . $name, $contents, FS_CHMOD_FILE );
			}
		}
		return true;
	}

	/**
	 * Points wp_handle_upload() at the private folder.
	 *
	 * @param array $dirs Upload dirs.
	 * @return array
	 */
	public static function filter_upload_dir( $dirs ) {
		// Built from the unfiltered value: calling wp_upload_dir() here would call this filter again.
		$base            = untrailingslashit( $dirs['basedir'] ) . '/' . self::DIR;
		$dirs['path']    = $base;
		$dirs['basedir'] = $base;
		$dirs['subdir']  = '';
		$dirs['url']     = '';
		$dirs['baseurl'] = '';
		return $dirs;
	}

	/**
	 * Stores the files sent for the file fields of a form.
	 *
	 * Must be called only after the submission nonce was verified (Submission::submit()).
	 *
	 * @param array $fields File fields of the form that are visible for this submission.
	 * @return array{0: string[], 1: array<int, array{field: string, name: string, file: string}>, 2: array<string, string>}
	 *               Absolute paths (for email attachments), stored file records, and errors by field name.
	 */
	public static function handle( $fields ) {
		$paths   = array();
		$records = array();
		$errors  = array();

		// The nonce was verified by Submission::submit() before this runs; every file is checked by wp_handle_upload().
		$files = isset( $_FILES['files'] ) && is_array( $_FILES['files'] ) ? $_FILES['files'] : array(); // phpcs:ignore WordPress.Security.NonceVerification.Missing, WordPress.Security.ValidatedSanitizedInput.InputNotSanitized

		require_once ABSPATH . 'wp-admin/includes/file.php';
		self::protect_directory();

		foreach ( $fields as $field ) {
			$name     = $field['name'];
			$label    = $field['label'] ? $field['label'] : $name;
			$uploaded = self::files_for( $files, $name );

			if ( empty( $uploaded ) ) {
				if ( ! empty( $field['required'] ) ) {
					/* translators: %s: field label. */
					$errors[ $name ] = sprintf( __( '%s is required.', 'md-codeworks-form-builder' ), $label );
				}
				continue;
			}

			$max     = ! empty( $field['multiple'] ) ? (int) $field['maxFiles'] : 1;
			$allowed = array_filter( explode( ',', (string) $field['allowedTypes'] ) );

			if ( count( $uploaded ) > $max ) {
				/* translators: 1: field label, 2: maximum number of files. */
				$errors[ $name ] = sprintf( _n( '%1$s accepts at most %2$d file.', '%1$s accepts at most %2$d files.', $max, 'md-codeworks-form-builder' ), $label, $max );
				continue;
			}

			foreach ( $uploaded as $file ) {
				if ( UPLOAD_ERR_OK !== (int) $file['error'] ) {
					/* translators: %s: field label. */
					$errors[ $name ] = sprintf( __( 'A file for %s could not be uploaded.', 'md-codeworks-form-builder' ), $label );
					continue;
				}
				$ext = strtolower( pathinfo( $file['name'], PATHINFO_EXTENSION ) );
				if ( $allowed && ! in_array( $ext, $allowed, true ) ) {
					/* translators: 1: file name, 2: allowed file extensions. */
					$errors[ $name ] = sprintf( __( '%1$s is not an allowed file type. Allowed: %2$s.', 'md-codeworks-form-builder' ), sanitize_file_name( $file['name'] ), implode( ', ', $allowed ) );
					continue;
				}

				$original     = sanitize_file_name( $file['name'] );
				$file['name'] = wp_generate_password( 16, false ) . '-' . $original;

				add_filter( 'upload_dir', array( __CLASS__, 'filter_upload_dir' ) );
				$result = wp_handle_upload(
					$file,
					array(
						'test_form' => false,
						'action'    => 'mdcwfb_submit',
					)
				);
				remove_filter( 'upload_dir', array( __CLASS__, 'filter_upload_dir' ) );

				if ( empty( $result['file'] ) ) {
					$errors[ $name ] = isset( $result['error'] ) ? sanitize_text_field( $result['error'] ) : __( 'The file could not be saved.', 'md-codeworks-form-builder' );
					continue;
				}
				$paths[]   = $result['file'];
				$records[] = array(
					'field' => $name,
					'name'  => $original,
					'file'  => basename( $result['file'] ),
				);
			}
		}

		if ( $errors ) {
			// Nothing is kept from a rejected submission.
			foreach ( $paths as $path ) {
				wp_delete_file( $path );
			}
			return array( array(), array(), $errors );
		}
		return array( $paths, $records, array() );
	}

	/**
	 * Normalizes $_FILES['files'][...][ $name ] into a list of single-file arrays.
	 *
	 * @param array  $files $_FILES['files'].
	 * @param string $name  Field name.
	 * @return array[]
	 */
	private static function files_for( $files, $name ) {
		if ( empty( $files['name'][ $name ] ) ) {
			return array();
		}
		$list = array();
		foreach ( (array) $files['name'][ $name ] as $i => $file_name ) {
			if ( '' === (string) $file_name ) {
				continue;
			}
			$pick   = static function ( $key ) use ( $files, $name, $i ) {
				$value = $files[ $key ][ $name ] ?? '';
				return is_array( $value ) ? ( $value[ $i ] ?? '' ) : $value;
			};
			$list[] = array(
				'name'     => (string) $file_name,
				'type'     => (string) $pick( 'type' ),
				'tmp_name' => (string) $pick( 'tmp_name' ),
				'error'    => (int) $pick( 'error' ),
				'size'     => (int) $pick( 'size' ),
			);
		}
		return $list;
	}

	/**
	 * Absolute path of a stored file record, or '' if it is not inside the private folder.
	 *
	 * Records from the plugin's earlier name stored an absolute "path"; those are accepted only
	 * inside that plugin's old folder.
	 *
	 * @param array $record File record.
	 * @return string
	 */
	public static function path_of( $record ) {
		$candidates = array();
		if ( ! empty( $record['file'] ) ) {
			$candidates[] = array( self::base_dir(), self::base_dir() . '/' . basename( (string) $record['file'] ) );
		}
		if ( ! empty( $record['path'] ) ) {
			$candidates[] = array( WP_CONTENT_DIR . '/merck-private-uploads', (string) $record['path'] );
		}
		foreach ( $candidates as $candidate ) {
			$base = realpath( $candidate[0] );
			$path = realpath( $candidate[1] );
			if ( $base && $path && 0 === strpos( wp_normalize_path( $path ), trailingslashit( wp_normalize_path( $base ) ) ) && is_file( $path ) ) {
				return $path;
			}
		}
		return '';
	}

	/**
	 * Admin link that downloads one file of an entry.
	 *
	 * @param int $entry_id Entry ID.
	 * @param int $index    File index in the entry.
	 * @return string
	 */
	public static function download_url( $entry_id, $index ) {
		return wp_nonce_url(
			add_query_arg(
				array(
					'action'   => 'mdcwfb_download',
					'entry_id' => (int) $entry_id,
					'file'     => (int) $index,
				),
				admin_url( 'admin-post.php' )
			),
			'mdcwfb_download_' . (int) $entry_id
		);
	}

	/**
	 * Streams a stored file to a user who may read entries.
	 */
	public static function download() {
		$entry_id = isset( $_GET['entry_id'] ) ? absint( $_GET['entry_id'] ) : 0;
		$index    = isset( $_GET['file'] ) ? absint( $_GET['file'] ) : 0;
		check_admin_referer( 'mdcwfb_download_' . $entry_id );
		if ( ! current_user_can( Entries::capability() ) ) {
			wp_die( esc_html__( 'You are not allowed to download this file.', 'md-codeworks-form-builder' ), 403 );
		}
		$entry = Entries::get( $entry_id );
		$files = $entry ? json_decode( (string) $entry->files, true ) : array();
		$path  = is_array( $files ) && isset( $files[ $index ] ) && is_array( $files[ $index ] ) ? self::path_of( $files[ $index ] ) : '';
		if ( ! $path ) {
			wp_die( esc_html__( 'File not found.', 'md-codeworks-form-builder' ), 404 );
		}
		$name = sanitize_file_name( $files[ $index ]['name'] ?? basename( $path ) );
		$type = wp_check_filetype( $path );
		nocache_headers();
		header( 'Content-Type: ' . ( $type['type'] ? $type['type'] : 'application/octet-stream' ) );
		header( 'Content-Disposition: attachment; filename="' . str_replace( '"', '', $name ) . '"' );
		header( 'Content-Length: ' . (string) filesize( $path ) );
		header( 'X-Content-Type-Options: nosniff' );
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_readfile -- Streams a private file to an authorized user.
		readfile( $path );
		exit;
	}

	/**
	 * Deletes the stored files of an entry.
	 *
	 * @param string $files_json The entry's "files" column.
	 */
	public static function delete_for_entry( $files_json ) {
		$files = json_decode( (string) $files_json, true );
		foreach ( is_array( $files ) ? $files : array() as $record ) {
			$path = is_array( $record ) ? self::path_of( $record ) : '';
			if ( $path ) {
				wp_delete_file( $path );
			}
		}
	}
}
