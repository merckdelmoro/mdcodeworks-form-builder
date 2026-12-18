<?php
/**
 * Creates demo forms, a demo page and sample entries on a TEST site.
 *
 * Run with WP-CLI on a throwaway site only:
 *   wp eval-file docs/testing/seed-demo.php
 *
 * Not shipped in the plugin zip.
 *
 * @package MDCodeworks_Form_Builder
 */

if ( ! defined( 'ABSPATH' ) || ! class_exists( 'MDCWFB\CPT' ) ) {
	echo "Run with wp eval-file on a site where the plugin is active.\n";
	return;
}

use MDCWFB\CPT;
use MDCWFB\Entries;

/**
 * Field helper.
 *
 * @param string $type  Type.
 * @param string $label Label.
 * @param string $name  Name.
 * @param array  $extra Extra keys.
 * @return array
 */
function mdcwfb_demo_field( $type, $label, $name, $extra = array() ) {
	return array_merge(
		array(
			'id'    => 'f_' . $name,
			'type'  => $type,
			'label' => $label,
			'name'  => $name,
		),
		$extra
	);
}

$forms = array(
	'Book an Appointment' => array(
		'settings' => array(
			'emailTo'        => get_option( 'admin_email' ),
			'emailSubject'   => 'New booking request',
			'successMessage' => 'Thanks! Your booking request is in. We will confirm it by email within one business day.',
			'submitText'     => 'Request booking',
			'sendEmail'      => true,
			'attachUploads'  => true,
		),
		'steps'    => array(
			array(
				'id'     => 'step_details',
				'title'  => 'Your details',
				'fields' => array(
					mdcwfb_demo_field( 'text', 'First name', 'first_name', array( 'required' => true, 'width' => 'half', 'placeholder' => 'Jane' ) ),
					mdcwfb_demo_field( 'text', 'Last name', 'last_name', array( 'required' => true, 'width' => 'half', 'placeholder' => 'Cooper' ) ),
					mdcwfb_demo_field( 'email', 'Email', 'email', array( 'required' => true, 'width' => 'half', 'placeholder' => 'jane@example.com' ) ),
					mdcwfb_demo_field( 'tel', 'Phone', 'phone', array( 'width' => 'half', 'placeholder' => '+1 555 0100' ) ),
					mdcwfb_demo_field( 'radio', 'Service', 'service', array( 'required' => true, 'options' => array( 'Consultation', 'Design review', 'Strategy session', 'Workshop' ) ) ),
				),
			),
			array(
				'id'     => 'step_time',
				'title'  => 'Date & time',
				'fields' => array(
					mdcwfb_demo_field(
						'calendar',
						'Preferred date',
						'date',
						array(
							'required'        => true,
							'minDate'         => '+1',
							'maxDate'         => '+60',
							'disableWeekends' => true,
							'description'     => 'Weekends and holidays are not available.',
						)
					),
					mdcwfb_demo_field(
						'time',
						'Preferred time',
						'time',
						array(
							'required' => true,
							'minTime'  => '09:00',
							'maxTime'  => '17:00',
							'timeStep' => 30,
							'width'    => 'half',
						)
					),
					mdcwfb_demo_field( 'select', 'Meeting type', 'meeting_type', array( 'options' => array( 'Video call', 'Phone call', 'In person' ), 'width' => 'half' ) ),
					mdcwfb_demo_field( 'text', 'Office address', 'address', array( 'conditions' => array( array( 'field' => 'meeting_type', 'operator' => 'equals', 'value' => 'In person' ) ) ) ),
				),
			),
			array(
				'id'     => 'step_more',
				'title'  => 'Anything else',
				'fields' => array(
					mdcwfb_demo_field( 'textarea', 'Notes', 'notes', array( 'placeholder' => 'Tell us what you would like to cover.' ) ),
					mdcwfb_demo_field( 'file', 'Attachments', 'attachments', array( 'multiple' => true, 'maxFiles' => 3, 'allowedTypes' => 'pdf,jpg,png' ) ),
					mdcwfb_demo_field( 'checkbox', 'Keep me posted', 'updates', array( 'options' => array( 'Send me a reminder the day before' ) ) ),
				),
			),
		),
	),
	'Contact Us'          => array(
		'settings' => array(
			'emailTo'        => get_option( 'admin_email' ),
			'emailSubject'   => 'New message from the website',
			'successMessage' => 'Thank you for reaching out. We will get back to you shortly.',
			'submitText'     => 'Send message',
			'sendEmail'      => true,
		),
		'steps'    => array(
			array(
				'id'     => 'step_1',
				'title'  => 'Message',
				'fields' => array(
					mdcwfb_demo_field( 'text', 'Name', 'name', array( 'required' => true, 'width' => 'half' ) ),
					mdcwfb_demo_field( 'email', 'Email', 'email', array( 'required' => true, 'width' => 'half' ) ),
					mdcwfb_demo_field( 'select', 'Topic', 'topic', array( 'options' => array( 'General question', 'Support', 'Partnership' ) ) ),
					mdcwfb_demo_field( 'date', 'Best day to reach you', 'callback_date', array( 'minDate' => 'today', 'width' => 'half' ) ),
					mdcwfb_demo_field( 'time', 'Best time', 'callback_time', array( 'minTime' => '08:00', 'maxTime' => '18:00', 'timeStep' => 60, 'width' => 'half' ) ),
					mdcwfb_demo_field( 'textarea', 'Message', 'message', array( 'required' => true ) ),
				),
			),
		),
	),
	'Event Registration'  => array(
		'settings' => array(
			'emailTo'        => get_option( 'admin_email' ),
			'emailSubject'   => 'New registration',
			'successMessage' => 'You are registered. See you there!',
			'submitText'     => 'Register',
			'sendEmail'      => true,
		),
		'steps'    => array(
			array(
				'id'     => 'step_1',
				'title'  => 'Registration',
				'fields' => array(
					mdcwfb_demo_field( 'text', 'Company', 'company', array( 'required' => true ) ),
					mdcwfb_demo_field(
						'repeater',
						'Attendees',
						'attendees',
						array(
							'subFields' => array(
								mdcwfb_demo_field( 'text', 'Full name', 'full_name', array( 'required' => true, 'width' => 'half' ) ),
								mdcwfb_demo_field( 'email', 'Email', 'email', array( 'width' => 'half' ) ),
							),
						)
					),
				),
			),
		),
	),
);

$ids = array();
foreach ( $forms as $title => $config ) {
	$existing = get_posts(
		array(
			'post_type'   => CPT::POST_TYPE,
			'post_status' => 'any',
			'title'       => $title,
			'numberposts' => 1,
			'fields'      => 'ids',
		)
	);
	$id       = $existing ? (int) $existing[0] : wp_insert_post(
		array(
			'post_type'   => CPT::POST_TYPE,
			'post_status' => 'publish',
			'post_title'  => $title,
		)
	);
	update_post_meta( $id, CPT::META_KEY, CPT::sanitize_config( $config ) );
	$ids[ $title ] = $id;
	echo esc_html( "Form {$title}: {$id}\n" );
}

$content = '<!-- wp:heading --><h2 class="wp-block-heading">Book a session</h2><!-- /wp:heading -->'
	. '<!-- wp:paragraph --><p>Pick a service, then choose a day and time that suits you.</p><!-- /wp:paragraph -->'
	. '<!-- wp:shortcode -->[mdcwfb_form id="' . $ids['Book an Appointment'] . '"]<!-- /wp:shortcode -->'
	. '<!-- wp:heading --><h2 class="wp-block-heading">Questions?</h2><!-- /wp:heading -->'
	. '<!-- wp:shortcode -->[mdcwfb_form id="' . $ids['Contact Us'] . '" display="modal" button_text="Contact us"]<!-- /wp:shortcode -->';

$page = get_page_by_path( 'book' );
$page_id = $page ? $page->ID : wp_insert_post(
	array(
		'post_type'    => 'page',
		'post_status'  => 'publish',
		'post_title'   => 'Book a Session',
		'post_name'    => 'book',
		'post_content' => $content,
	)
);
echo esc_html( "Page: {$page_id}\n" );

// Sample entries for the screenshots.
$people = array(
	array( 'Jane', 'Cooper', 'jane.cooper@example.com', 'Consultation', '+3', '10:00', 'Video call' ),
	array( 'Devon', 'Lane', 'devon.lane@example.com', 'Design review', '+5', '14:30', 'In person' ),
	array( 'Priya', 'Shah', 'priya.shah@example.com', 'Strategy session', '+8', '09:30', 'Phone call' ),
	array( 'Marcus', 'Chen', 'marcus.chen@example.com', 'Workshop', '+12', '11:00', 'Video call' ),
	array( 'Elena', 'Rossi', 'elena.rossi@example.com', 'Consultation', '+15', '16:00', 'Video call' ),
);
foreach ( $people as $p ) {
	$date = \MDCWFB\Fields::resolve_date_rule( $p[4] );
	Entries::insert(
		$ids['Book an Appointment'],
		array(
			'first_name'   => $p[0],
			'last_name'    => $p[1],
			'email'        => $p[2],
			'phone'        => '+1 555 01' . wp_rand( 10, 99 ),
			'service'      => $p[3],
			'date'         => $date,
			'time'         => $p[5],
			'meeting_type' => $p[6],
			'notes'        => 'Looking forward to it.',
			'updates'      => array( 'Send me a reminder the day before' ),
		)
	);
}
echo "Entries added.\n";
