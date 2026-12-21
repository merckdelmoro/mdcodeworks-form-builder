<?php
/**
 * Plugin Name:       MD Codeworks - Form Builder
 * Plugin URI:        https://github.com/merckdelmoro/mdcodeworks-form-builder
 * Description:       Visual multi-step form builder with date, time and calendar fields, conditional logic, repeaters, private file uploads, saved entries, a block, a shortcode and Elementor widgets.
 * Version:           3.1.0
 * Requires at least: 6.6
 * Requires PHP:      7.4
 * Author:            merckdelmoro
 * Author URI:        https://profiles.wordpress.org/merckdelmoro/
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       md-codeworks-form-builder
 * Domain Path:       /languages
 *
 * @package MDCodeworks_Form_Builder
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'MDCWFB_VERSION', '3.1.0' );
define( 'MDCWFB_DB_VERSION', '1.0.0' );
define( 'MDCWFB_FILE', __FILE__ );
define( 'MDCWFB_PATH', plugin_dir_path( __FILE__ ) );
define( 'MDCWFB_URL', plugin_dir_url( __FILE__ ) );
define( 'MDCWFB_BASENAME', plugin_basename( __FILE__ ) );

require_once MDCWFB_PATH . 'includes/class-plugin.php';

register_activation_hook( MDCWFB_FILE, array( 'MDCWFB\Installer', 'activate' ) );

MDCWFB\Plugin::instance();
