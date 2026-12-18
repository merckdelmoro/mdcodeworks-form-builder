<?php
/**
 * Elementor widgets: "MD Form" (inline) and "MD Form Popup" (button + popup).
 * Loaded only when Elementor is active. Both render through Shortcode::render().
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB\Integrations;

use MDCWFB\CPT;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers the widgets.
 */
class Elementor {

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( 'elementor/widgets/register', array( __CLASS__, 'register_widgets' ) );
	}

	/**
	 * Registers both widgets.
	 *
	 * @param \Elementor\Widgets_Manager $widgets_manager Manager.
	 */
	public static function register_widgets( $widgets_manager ) {
		require_once __DIR__ . '/class-elementor-widgets.php';
		$widgets_manager->register( new Elementor_Inline_Widget() );
		$widgets_manager->register( new Elementor_Popup_Widget() );
	}

	/**
	 * Options of the "Form" control.
	 *
	 * @return array
	 */
	public static function forms() {
		return CPT::forms_for_select();
	}
}
