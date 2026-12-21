<?php
/**
 * Receives form submissions (admin-ajax), validates them, stores the entry and sends the email.
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Submission handler.
 */
class Submission {

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( 'wp_ajax_mdcwfb_submit', array( __CLASS__, 'submit' ) );
		add_action( 'wp_ajax_nopriv_mdcwfb_submit', array( __CLASS__, 'submit' ) );
	}

	/**
	 * Verifies a reCAPTCHA v2 token with Google.
	 *
	 * @param string $token      Token from the browser.
	 * @param string $secret_key Secret key.
	 * @return bool
	 */
	private static function verify_recaptcha( $token, $secret_key ) {
		if ( '' === $secret_key ) {
			return true;
		}
		if ( '' === $token ) {
			return false;
		}
		$response = wp_remote_post(
			'https://www.google.com/recaptcha/api/siteverify',
			array(
				'timeout' => 15,
				'body'    => array(
					'secret'   => $secret_key,
					'response' => $token,
				),
			)
		);
		if ( is_wp_error( $response ) ) {
			return false;
		}
		$body = json_decode( wp_remote_retrieve_body( $response ), true );
		return is_array( $body ) && ! empty( $body['success'] );
	}

	/**
	 * Handles one submission. Always answers with JSON.
	 */
	public static function submit() {
		if ( ! check_ajax_referer( 'mdcwfb_submit', 'nonce', false ) ) {
			wp_send_json_error( array( 'message' => __( 'Your session has expired. Please reload the page and try again.', 'md-codeworks-form-builder' ) ), 403 );
		}

		$form_id = isset( $_POST['formId'] ) ? absint( $_POST['formId'] ) : 0;
		if ( ! $form_id || CPT::POST_TYPE !== get_post_type( $form_id ) || 'publish' !== get_post_status( $form_id ) ) {
			wp_send_json_error( array( 'message' => __( 'This form is not available.', 'md-codeworks-form-builder' ) ), 400 );
		}

		// Honeypot: real visitors never fill this hidden field.
		if ( ! empty( $_POST['mdcwfb_hp'] ) ) {
			wp_send_json_success( array( 'message' => __( 'Thank you.', 'md-codeworks-form-builder' ) ) );
		}

		$config   = CPT::get_config( $form_id );
		$settings = $config['settings'];

		if ( ! empty( $settings['enableRecaptcha'] ) && Settings::recaptcha_ready() ) {
			$token = isset( $_POST['recaptcha'] ) ? sanitize_text_field( wp_unslash( $_POST['recaptcha'] ) ) : '';
			if ( ! self::verify_recaptcha( $token, Settings::recaptcha_keys()['secret'] ) ) {
				wp_send_json_error( array( 'message' => __( 'Please confirm that you are not a robot.', 'md-codeworks-form-builder' ) ), 403 );
			}
		}

		// phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- JSON document; every value is sanitized per field type below.
		$raw    = isset( $_POST['values'] ) ? json_decode( wp_unslash( $_POST['values'] ), true ) : array();
		$raw    = is_array( $raw ) ? $raw : array();
		$values = array();
		$errors = array();

		// Sanitize first, so conditions are evaluated on clean values.
		$all_fields = array();
		foreach ( $config['steps'] as $step ) {
			foreach ( $step['fields'] as $field ) {
				$all_fields[] = $field;
				if ( 'file' !== $field['type'] ) {
					$values[ $field['name'] ] = Fields::sanitize_value( $field, $raw[ $field['name'] ] ?? '' );
				}
			}
		}

		$file_fields = array();
		foreach ( $all_fields as $field ) {
			$label = $field['label'] ? $field['label'] : $field['name'];
			if ( ! Fields::is_visible( $field, $values ) ) {
				unset( $values[ $field['name'] ] );
				continue;
			}
			if ( 'file' === $field['type'] ) {
				$file_fields[] = $field;
				continue;
			}
			$message = Fields::validate_value( $field, $values[ $field['name'] ], $label );
			if ( $message ) {
				$errors[ $field['name'] ] = $message;
			}
			if ( 'repeater' === $field['type'] ) {
				foreach ( $values[ $field['name'] ] as $row_index => $row ) {
					foreach ( $field['subFields'] as $sub ) {
						if ( ! Fields::is_visible( $sub, array_merge( $values, $row ) ) ) {
							continue;
						}
						/* translators: 1: repeater label, 2: row number, 3: sub-field label. */
						$sub_label = sprintf( __( '%1$s (row %2$d): %3$s', 'md-codeworks-form-builder' ), $label, $row_index + 1, $sub['label'] ? $sub['label'] : $sub['name'] );
						$message   = Fields::validate_value( $sub, $row[ $sub['name'] ] ?? '', $sub_label );
						if ( $message && ! isset( $errors[ $field['name'] ] ) ) {
							$errors[ $field['name'] ] = $message;
						}
					}
				}
			}
		}

		if ( $errors ) {
			wp_send_json_error(
				array(
					'message' => __( 'Please correct the highlighted fields.', 'md-codeworks-form-builder' ),
					'errors'  => $errors,
				),
				422
			);
		}

		list( $paths, $records, $file_errors ) = Uploads::handle( $file_fields );
		if ( $file_errors ) {
			wp_send_json_error(
				array(
					'message' => __( 'Please correct the highlighted fields.', 'md-codeworks-form-builder' ),
					'errors'  => $file_errors,
				),
				422
			);
		}

		/**
		 * Filters the values before the entry is saved and emailed.
		 *
		 * @param array $values  Sanitized, validated values keyed by field name.
		 * @param int   $form_id Form ID.
		 */
		$values   = (array) apply_filters( 'mdcwfb_submission_values', $values, $form_id );
		$entry_id = Entries::insert( $form_id, $values, $records );
		wp_cache_delete( 'unread', 'mdcwfb' );

		$sent = true;
		if ( ! empty( $settings['sendEmail'] ) ) {
			$sent = self::send_email( $form_id, $config, $values, $records, $paths, $entry_id );
		}

		/**
		 * Fires after a submission was saved.
		 *
		 * @param int   $entry_id Entry ID (0 if the entry could not be saved).
		 * @param int   $form_id  Form ID.
		 * @param array $values   Values.
		 */
		do_action( 'mdcwfb_after_submission', $entry_id, $form_id, $values );

		if ( ! $entry_id && ! $sent ) {
			wp_send_json_error( array( 'message' => __( 'Sorry, your message could not be sent. Please try again later.', 'md-codeworks-form-builder' ) ), 500 );
		}

		wp_send_json_success(
			array(
				'message' => $settings['successMessage'] ? $settings['successMessage'] : __( 'Thank you. Your message has been sent.', 'md-codeworks-form-builder' ),
			)
		);
	}

	/**
	 * Sends the notification email.
	 *
	 * @param int   $form_id  Form ID.
	 * @param array $config   Configuration.
	 * @param array $values   Values.
	 * @param array $records  Stored file records.
	 * @param array $paths    Absolute file paths.
	 * @param int   $entry_id Entry ID.
	 * @return bool
	 */
	private static function send_email( $form_id, $config, $values, $records, $paths, $entry_id ) {
		$settings = $config['settings'];
		$to       = $settings['emailTo'] ? $settings['emailTo'] : get_option( 'admin_email' );
		$subject  = $settings['emailSubject'] ? $settings['emailSubject'] : __( 'New form submission', 'md-codeworks-form-builder' );
		$reply_to = '';

		/* translators: %s: form title. */
		$lines = array( sprintf( __( 'Form: %s', 'md-codeworks-form-builder' ), get_the_title( $form_id ) ), '' );
		foreach ( $config['steps'] as $step ) {
			$step_lines = array();
			foreach ( $step['fields'] as $field ) {
				if ( 'file' === $field['type'] || ! array_key_exists( $field['name'], $values ) ) {
					continue;
				}
				$value = Fields::display_value( $field, $values[ $field['name'] ] );
				if ( 'email' === $field['type'] && ! $reply_to && is_email( $value ) ) {
					$reply_to = $value;
				}
				$step_lines[] = ( $field['label'] ? $field['label'] : $field['name'] ) . ':';
				$step_lines[] = '' === $value ? '-' : $value;
				$step_lines[] = '';
			}
			if ( $step_lines ) {
				if ( count( $config['steps'] ) > 1 && $step['title'] ) {
					$lines[] = '--- ' . $step['title'] . ' ---';
				}
				$lines = array_merge( $lines, $step_lines );
			}
		}
		if ( $records ) {
			$lines[] = '--- ' . __( 'Files', 'md-codeworks-form-builder' ) . ' ---';
			foreach ( $records as $record ) {
				$lines[] = $record['name'];
			}
			$lines[] = '';
		}
		if ( $entry_id ) {
			$lines[] = __( 'View this entry:', 'md-codeworks-form-builder' ) . ' ' . Entries::url(
				array(
					'view'     => 'entry',
					'entry_id' => $entry_id,
				)
			);
		}

		$headers = array( 'Content-Type: text/plain; charset=UTF-8' );
		if ( $reply_to ) {
			$headers[] = 'Reply-To: ' . $reply_to;
		}

		/**
		 * Filters the notification email before it is sent.
		 *
		 * @param array $email   to, subject, message, headers, attachments.
		 * @param int   $form_id Form ID.
		 * @param array $values  Values.
		 */
		$email = (array) apply_filters(
			'mdcwfb_email',
			array(
				'to'          => $to,
				'subject'     => $subject,
				'message'     => implode( "\n", $lines ),
				'headers'     => $headers,
				'attachments' => ! empty( $settings['attachUploads'] ) ? $paths : array(),
			),
			$form_id,
			$values
		);

		return wp_mail( $email['to'], $email['subject'], $email['message'], $email['headers'], $email['attachments'] );
	}
}
