<?php
/**
 * Field types: the schema of one field, its sanitizing, server-side validation and formatting.
 *
 * The same rules are mirrored in src/shared/rules.js for the browser. PHP is the authority:
 * every submission is validated here again.
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Field registry and rules.
 */
class Fields {

	/**
	 * Field types the builder offers. "group" is only used to arrange the builder palette.
	 *
	 * @return array<string, array{label: string, group: string, sub: bool}>
	 */
	public static function types() {
		return array(
			'text'     => array( 'label' => __( 'Text', 'md-codeworks-form-builder' ), 'group' => 'basic', 'sub' => true ),
			'email'    => array( 'label' => __( 'Email', 'md-codeworks-form-builder' ), 'group' => 'basic', 'sub' => true ),
			'tel'      => array( 'label' => __( 'Phone', 'md-codeworks-form-builder' ), 'group' => 'basic', 'sub' => true ),
			'number'   => array( 'label' => __( 'Number', 'md-codeworks-form-builder' ), 'group' => 'basic', 'sub' => true ),
			'textarea' => array( 'label' => __( 'Paragraph', 'md-codeworks-form-builder' ), 'group' => 'basic', 'sub' => true ),
			'select'   => array( 'label' => __( 'Dropdown', 'md-codeworks-form-builder' ), 'group' => 'choice', 'sub' => true ),
			'radio'    => array( 'label' => __( 'Radio buttons', 'md-codeworks-form-builder' ), 'group' => 'choice', 'sub' => true ),
			'checkbox' => array( 'label' => __( 'Checkboxes', 'md-codeworks-form-builder' ), 'group' => 'choice', 'sub' => true ),
			'date'     => array( 'label' => __( 'Date', 'md-codeworks-form-builder' ), 'group' => 'datetime', 'sub' => true ),
			'time'     => array( 'label' => __( 'Time', 'md-codeworks-form-builder' ), 'group' => 'datetime', 'sub' => true ),
			'calendar' => array( 'label' => __( 'Calendar', 'md-codeworks-form-builder' ), 'group' => 'datetime', 'sub' => false ),
			'file'     => array( 'label' => __( 'File upload', 'md-codeworks-form-builder' ), 'group' => 'advanced', 'sub' => false ),
			'repeater' => array( 'label' => __( 'Repeater', 'md-codeworks-form-builder' ), 'group' => 'advanced', 'sub' => false ),
		);
	}

	/**
	 * Whether a type is a date type (stored as YYYY-MM-DD).
	 *
	 * @param string $type Field type.
	 * @return bool
	 */
	public static function is_date_type( $type ) {
		return in_array( $type, array( 'date', 'calendar' ), true );
	}

	/**
	 * Sanitizes one field definition coming from the builder.
	 *
	 * @param mixed $field     Raw field.
	 * @param bool  $is_sub    Whether the field sits inside a repeater.
	 * @return array
	 */
	public static function sanitize_definition( $field, $is_sub = false ) {
		$field = is_array( $field ) ? $field : array();
		$types = self::types();
		$type  = sanitize_key( $field['type'] ?? 'text' );
		if ( ! isset( $types[ $type ] ) || ( $is_sub && ! $types[ $type ]['sub'] ) ) {
			$type = 'text';
		}

		$options = array();
		foreach ( (array) ( $field['options'] ?? array() ) as $option ) {
			$option = sanitize_text_field( (string) $option );
			if ( '' !== $option ) {
				$options[] = $option;
			}
		}

		$conditions = array();
		foreach ( (array) ( $field['conditions'] ?? array() ) as $condition ) {
			if ( ! is_array( $condition ) ) {
				continue;
			}
			$operator     = sanitize_key( $condition['operator'] ?? 'equals' );
			$conditions[] = array(
				'field'    => sanitize_key( $condition['field'] ?? '' ),
				'operator' => in_array( $operator, array( 'equals', 'not_equals', 'contains', 'not_empty', 'empty' ), true ) ? $operator : 'equals',
				'value'    => sanitize_text_field( (string) ( $condition['value'] ?? '' ) ),
			);
		}

		$disabled_dates = array();
		foreach ( (array) ( $field['disabledDates'] ?? array() ) as $date ) {
			$date = sanitize_text_field( (string) $date );
			if ( self::parse_date( $date ) ) {
				$disabled_dates[] = $date;
			}
		}

		$sub_fields = array();
		if ( ! $is_sub && 'repeater' === $type ) {
			foreach ( (array) ( $field['subFields'] ?? array() ) as $sub_field ) {
				$sub_fields[] = self::sanitize_definition( $sub_field, true );
			}
		}

		$name = sanitize_key( $field['name'] ?? '' );
		if ( '' === $name ) {
			$name = sanitize_key( uniqid( 'field_' ) );
		}

		return array(
			'id'              => sanitize_key( $field['id'] ?? '' ) ? sanitize_key( $field['id'] ) : sanitize_key( uniqid( 'field_' ) ),
			'label'           => sanitize_text_field( (string) ( $field['label'] ?? '' ) ),
			'name'            => $name,
			'type'            => $type,
			'placeholder'     => sanitize_text_field( (string) ( $field['placeholder'] ?? '' ) ),
			'description'     => sanitize_text_field( (string) ( $field['description'] ?? '' ) ),
			'width'           => 'half' === ( $field['width'] ?? '' ) ? 'half' : 'full',
			'required'        => ! empty( $field['required'] ),
			'hideLabel'       => ! empty( $field['hideLabel'] ),
			'multiple'        => ! empty( $field['multiple'] ),
			'maxFiles'        => min( 20, max( 1, absint( $field['maxFiles'] ?? 5 ) ) ),
			'allowedTypes'    => self::sanitize_extensions( (string) ( $field['allowedTypes'] ?? 'jpg,jpeg,png,pdf,doc,docx' ) ),
			'minDate'         => self::sanitize_date_rule( (string) ( $field['minDate'] ?? '' ) ),
			'maxDate'         => self::sanitize_date_rule( (string) ( $field['maxDate'] ?? '' ) ),
			'disableWeekends' => ! empty( $field['disableWeekends'] ),
			'disabledDates'   => $disabled_dates,
			'minTime'         => self::parse_time( (string) ( $field['minTime'] ?? '' ) ) ? (string) $field['minTime'] : '',
			'maxTime'         => self::parse_time( (string) ( $field['maxTime'] ?? '' ) ) ? (string) $field['maxTime'] : '',
			'timeStep'        => min( 720, max( 1, absint( $field['timeStep'] ?? 15 ) ) ),
			'options'         => $options,
			'conditions'      => $conditions,
			'subFields'       => $sub_fields,
		);
	}

	/**
	 * Keeps a comma-separated list of file extensions that WordPress itself allows.
	 *
	 * @param string $list Raw list.
	 * @return string
	 */
	public static function sanitize_extensions( $list ) {
		$allowed_mimes = get_allowed_mime_types();
		$known         = array();
		foreach ( array_keys( $allowed_mimes ) as $pattern ) {
			foreach ( explode( '|', $pattern ) as $ext ) {
				$known[ $ext ] = true;
			}
		}
		$clean = array();
		foreach ( explode( ',', strtolower( $list ) ) as $ext ) {
			$ext = preg_replace( '/[^a-z0-9]/', '', $ext );
			if ( $ext && isset( $known[ $ext ] ) ) {
				$clean[ $ext ] = $ext;
			}
		}
		return implode( ',', $clean );
	}

	/**
	 * A date rule is empty, "today", a day offset such as "+7" or "-1", or a YYYY-MM-DD date.
	 *
	 * @param string $rule Raw rule.
	 * @return string
	 */
	public static function sanitize_date_rule( $rule ) {
		$rule = strtolower( trim( $rule ) );
		if ( '' === $rule || 'today' === $rule || preg_match( '/^[+-]\d{1,4}$/', $rule ) || self::parse_date( $rule ) ) {
			return $rule;
		}
		return '';
	}

	/**
	 * Turns a date rule into a YYYY-MM-DD date in the site's time zone.
	 *
	 * @param string $rule Rule.
	 * @return string Empty when there is no limit.
	 */
	public static function resolve_date_rule( $rule ) {
		if ( '' === $rule ) {
			return '';
		}
		if ( self::parse_date( $rule ) ) {
			return $rule;
		}
		$today = new \DateTimeImmutable( 'today', wp_timezone() );
		if ( 'today' === $rule ) {
			return $today->format( 'Y-m-d' );
		}
		$days = (int) $rule;
		return $today->modify( ( $days >= 0 ? '+' : '' ) . $days . ' days' )->format( 'Y-m-d' );
	}

	/**
	 * Parses a strict YYYY-MM-DD date.
	 *
	 * @param string $value Value.
	 * @return \DateTimeImmutable|null
	 */
	public static function parse_date( $value ) {
		if ( ! is_string( $value ) || ! preg_match( '/^(\d{4})-(\d{2})-(\d{2})$/', $value, $m ) ) {
			return null;
		}
		if ( ! checkdate( (int) $m[2], (int) $m[3], (int) $m[1] ) ) {
			return null;
		}
		return new \DateTimeImmutable( $value, wp_timezone() );
	}

	/**
	 * Parses a strict 24-hour HH:MM time.
	 *
	 * @param string $value Value.
	 * @return int|null Minutes after midnight.
	 */
	public static function parse_time( $value ) {
		if ( ! is_string( $value ) || ! preg_match( '/^([01]\d|2[0-3]):([0-5]\d)$/', $value, $m ) ) {
			return null;
		}
		return (int) $m[1] * 60 + (int) $m[2];
	}

	/**
	 * Whether a field is shown for the given values (all conditions must pass).
	 *
	 * @param array $field  Field.
	 * @param array $values Submitted values.
	 * @return bool
	 */
	public static function is_visible( $field, $values ) {
		foreach ( $field['conditions'] ?? array() as $condition ) {
			$target     = sanitize_key( $condition['field'] ?? '' );
			$expect     = (string) ( $condition['value'] ?? '' );
			$actual_raw = $values[ $target ] ?? '';
			$actual     = is_array( $actual_raw ) ? implode( ',', array_map( 'strval', $actual_raw ) ) : (string) $actual_raw;
			switch ( $condition['operator'] ?? 'equals' ) {
				case 'not_equals':
					$pass = $actual !== $expect;
					break;
				case 'contains':
					$pass = false !== strpos( $actual, $expect );
					break;
				case 'not_empty':
					$pass = '' !== trim( $actual );
					break;
				case 'empty':
					$pass = '' === trim( $actual );
					break;
				default:
					$pass = $actual === $expect;
			}
			if ( ! $pass ) {
				return false;
			}
		}
		return true;
	}

	/**
	 * Sanitizes one submitted value according to its field type.
	 *
	 * @param array $field Field.
	 * @param mixed $value Raw value (already JSON-decoded).
	 * @return mixed
	 */
	public static function sanitize_value( $field, $value ) {
		$type = $field['type'] ?? 'text';
		switch ( $type ) {
			case 'checkbox':
				$clean = array();
				foreach ( is_array( $value ) ? $value : array( $value ) as $item ) {
					$item = is_scalar( $item ) ? sanitize_text_field( (string) $item ) : '';
					if ( '' !== $item ) {
						$clean[] = $item;
					}
				}
				return array_values( array_unique( $clean ) );
			case 'repeater':
				$rows = array();
				foreach ( is_array( $value ) ? array_slice( $value, 0, 50 ) : array() as $row ) {
					$clean_row = array();
					foreach ( $field['subFields'] ?? array() as $sub ) {
						$clean_row[ $sub['name'] ] = self::sanitize_value( $sub, is_array( $row ) ? ( $row[ $sub['name'] ] ?? '' ) : '' );
					}
					$rows[] = $clean_row;
				}
				return $rows;
			case 'textarea':
				return is_scalar( $value ) ? sanitize_textarea_field( (string) $value ) : '';
			case 'email':
				return is_scalar( $value ) ? sanitize_email( (string) $value ) : '';
			default:
				return is_scalar( $value ) ? sanitize_text_field( (string) $value ) : '';
		}
	}

	/**
	 * Validates one (already sanitized) value. Returns an error message or an empty string.
	 *
	 * @param array  $field Field.
	 * @param mixed  $value Value.
	 * @param string $label Label used in messages.
	 * @return string
	 */
	public static function validate_value( $field, $value, $label ) {
		$type  = $field['type'] ?? 'text';
		$empty = is_array( $value ) ? empty( $value ) : '' === trim( (string) $value );

		if ( $empty ) {
			/* translators: %s: field label. */
			return ! empty( $field['required'] ) && 'file' !== $type ? sprintf( __( '%s is required.', 'md-codeworks-form-builder' ), $label ) : '';
		}

		switch ( $type ) {
			case 'email':
				if ( ! is_email( $value ) ) {
					/* translators: %s: field label. */
					return sprintf( __( '%s must be a valid email address.', 'md-codeworks-form-builder' ), $label );
				}
				break;
			case 'number':
				if ( ! is_numeric( $value ) ) {
					/* translators: %s: field label. */
					return sprintf( __( '%s must be a number.', 'md-codeworks-form-builder' ), $label );
				}
				break;
			case 'select':
			case 'radio':
				if ( ! empty( $field['options'] ) && ! in_array( $value, $field['options'], true ) ) {
					/* translators: %s: field label. */
					return sprintf( __( 'Please choose a valid option for %s.', 'md-codeworks-form-builder' ), $label );
				}
				break;
			case 'checkbox':
				if ( ! empty( $field['options'] ) && array_diff( (array) $value, $field['options'] ) ) {
					/* translators: %s: field label. */
					return sprintf( __( 'Please choose valid options for %s.', 'md-codeworks-form-builder' ), $label );
				}
				break;
			case 'date':
			case 'calendar':
				return self::validate_date( $field, (string) $value, $label );
			case 'time':
				return self::validate_time( $field, (string) $value, $label );
		}
		return '';
	}

	/**
	 * Date rules: format, earliest and latest date, weekends and blocked dates.
	 *
	 * @param array  $field Field.
	 * @param string $value YYYY-MM-DD.
	 * @param string $label Label.
	 * @return string
	 */
	private static function validate_date( $field, $value, $label ) {
		$date = self::parse_date( $value );
		if ( ! $date ) {
			/* translators: %s: field label. */
			return sprintf( __( '%s must be a valid date.', 'md-codeworks-form-builder' ), $label );
		}
		$min = self::resolve_date_rule( $field['minDate'] ?? '' );
		$max = self::resolve_date_rule( $field['maxDate'] ?? '' );
		if ( $min && $value < $min ) {
			/* translators: 1: field label, 2: earliest allowed date. */
			return sprintf( __( '%1$s must be on or after %2$s.', 'md-codeworks-form-builder' ), $label, self::format_date( $min ) );
		}
		if ( $max && $value > $max ) {
			/* translators: 1: field label, 2: latest allowed date. */
			return sprintf( __( '%1$s must be on or before %2$s.', 'md-codeworks-form-builder' ), $label, self::format_date( $max ) );
		}
		if ( ! empty( $field['disableWeekends'] ) && (int) $date->format( 'N' ) >= 6 ) {
			/* translators: %s: field label. */
			return sprintf( __( '%s cannot be on a weekend.', 'md-codeworks-form-builder' ), $label );
		}
		if ( in_array( $value, $field['disabledDates'] ?? array(), true ) ) {
			/* translators: %s: field label. */
			return sprintf( __( 'The chosen date for %s is not available.', 'md-codeworks-form-builder' ), $label );
		}
		return '';
	}

	/**
	 * Time rules: format, earliest and latest time, and the minute step.
	 *
	 * @param array  $field Field.
	 * @param string $value HH:MM.
	 * @param string $label Label.
	 * @return string
	 */
	private static function validate_time( $field, $value, $label ) {
		$minutes = self::parse_time( $value );
		if ( null === $minutes ) {
			/* translators: %s: field label. */
			return sprintf( __( '%s must be a valid time.', 'md-codeworks-form-builder' ), $label );
		}
		$min = self::parse_time( $field['minTime'] ?? '' );
		$max = self::parse_time( $field['maxTime'] ?? '' );
		if ( null !== $min && $minutes < $min ) {
			/* translators: 1: field label, 2: earliest allowed time. */
			return sprintf( __( '%1$s must be at or after %2$s.', 'md-codeworks-form-builder' ), $label, self::format_time( $field['minTime'] ) );
		}
		if ( null !== $max && $minutes > $max ) {
			/* translators: 1: field label, 2: latest allowed time. */
			return sprintf( __( '%1$s must be at or before %2$s.', 'md-codeworks-form-builder' ), $label, self::format_time( $field['maxTime'] ) );
		}
		$step = max( 1, (int) ( $field['timeStep'] ?? 1 ) );
		if ( $step > 1 && 0 !== ( $minutes - ( null !== $min ? $min : 0 ) ) % $step ) {
			/* translators: 1: field label, 2: number of minutes. */
			return sprintf( __( '%1$s must be in steps of %2$d minutes.', 'md-codeworks-form-builder' ), $label, $step );
		}
		return '';
	}

	/**
	 * Formats a YYYY-MM-DD date with the site's date format.
	 *
	 * @param string $value Date.
	 * @return string
	 */
	public static function format_date( $value ) {
		$date = self::parse_date( $value );
		return $date ? wp_date( get_option( 'date_format' ), $date->getTimestamp() ) : $value;
	}

	/**
	 * Formats a HH:MM time with the site's time format.
	 *
	 * @param string $value Time.
	 * @return string
	 */
	public static function format_time( $value ) {
		$minutes = self::parse_time( $value );
		if ( null === $minutes ) {
			return $value;
		}
		$date = new \DateTimeImmutable( 'today ' . $value, wp_timezone() );
		return wp_date( get_option( 'time_format' ), $date->getTimestamp() );
	}

	/**
	 * Human-readable value for emails and the entries screens.
	 *
	 * @param array $field Field.
	 * @param mixed $value Value.
	 * @return string
	 */
	public static function display_value( $field, $value ) {
		$type = $field['type'] ?? 'text';
		if ( 'repeater' === $type ) {
			$lines = array();
			foreach ( is_array( $value ) ? $value : array() as $i => $row ) {
				/* translators: %d: row number. */
				$lines[] = sprintf( __( 'Row %d', 'md-codeworks-form-builder' ), $i + 1 );
				foreach ( $field['subFields'] ?? array() as $sub ) {
					$lines[] = '  ' . ( $sub['label'] ? $sub['label'] : $sub['name'] ) . ': ' . self::display_value( $sub, is_array( $row ) ? ( $row[ $sub['name'] ] ?? '' ) : '' );
				}
			}
			return implode( "\n", $lines );
		}
		if ( is_array( $value ) ) {
			return implode( ', ', array_map( 'strval', $value ) );
		}
		$value = (string) $value;
		if ( '' !== $value && self::is_date_type( $type ) ) {
			return self::format_date( $value );
		}
		if ( '' !== $value && 'time' === $type ) {
			return self::format_time( $value );
		}
		return $value;
	}
}
