<?php
/**
 * Elementor widget classes. Required only from Elementor::register_widgets(), after Elementor loaded.
 *
 * @package MDCodeworks_Form_Builder
 */

namespace MDCWFB\Integrations;

use Elementor\Controls_Manager;
use Elementor\Widget_Base;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Shared controls and rendering.
 */
abstract class Elementor_Form_Widget_Base extends Widget_Base {

	/**
	 * Icon.
	 *
	 * @return string
	 */
	public function get_icon() {
		return 'eicon-form-horizontal';
	}

	/**
	 * Category.
	 *
	 * @return string[]
	 */
	public function get_categories() {
		return array( 'general' );
	}

	/**
	 * Search keywords.
	 *
	 * @return string[]
	 */
	public function get_keywords() {
		return array( 'form', 'contact', 'booking', 'calendar', 'md codeworks' );
	}

	/**
	 * Script handles.
	 *
	 * @return string[]
	 */
	public function get_script_depends() {
		return array( 'mdcwfb-frontend' );
	}

	/**
	 * Style handles.
	 *
	 * @return string[]
	 */
	public function get_style_depends() {
		return array( 'mdcwfb-frontend' );
	}

	/**
	 * "Form" select and title controls.
	 */
	protected function register_form_controls() {
		$this->add_control(
			'form_id',
			array(
				'label'   => esc_html__( 'Form', 'md-codeworks-form-builder' ),
				'type'    => Controls_Manager::SELECT,
				'options' => Elementor::forms(),
				'default' => '',
			)
		);
		$this->add_control(
			'form_title',
			array(
				'label'       => esc_html__( 'Title', 'md-codeworks-form-builder' ),
				'type'        => Controls_Manager::TEXT,
				'placeholder' => esc_html__( 'Form title', 'md-codeworks-form-builder' ),
			)
		);
		$this->add_control(
			'show_title',
			array(
				'label'        => esc_html__( 'Show title', 'md-codeworks-form-builder' ),
				'type'         => Controls_Manager::SWITCHER,
				'return_value' => 'yes',
				'default'      => 'yes',
			)
		);
	}

	/**
	 * Colour and shape controls. They set the CSS custom properties of the form.
	 */
	protected function register_style_controls() {
		$this->start_controls_section(
			'section_style_form',
			array(
				'label' => esc_html__( 'Form', 'md-codeworks-form-builder' ),
				'tab'   => Controls_Manager::TAB_STYLE,
			)
		);
		$colors = array(
			'accent'     => esc_html__( 'Accent', 'md-codeworks-form-builder' ),
			'surface'    => esc_html__( 'Background', 'md-codeworks-form-builder' ),
			'text'       => esc_html__( 'Text', 'md-codeworks-form-builder' ),
			'field-bg'   => esc_html__( 'Field background', 'md-codeworks-form-builder' ),
			'field-line' => esc_html__( 'Field border', 'md-codeworks-form-builder' ),
		);
		foreach ( $colors as $key => $label ) {
			$this->add_control(
				'color_' . str_replace( '-', '_', $key ),
				array(
					'label'     => $label,
					'type'      => Controls_Manager::COLOR,
					'selectors' => array( '{{WRAPPER}} .mdcwfb-root' => '--mdcwfb-' . $key . ': {{VALUE}};' ),
				)
			);
		}
		$this->add_control(
			'radius',
			array(
				'label'      => esc_html__( 'Corner radius', 'md-codeworks-form-builder' ),
				'type'       => Controls_Manager::SLIDER,
				'size_units' => array( 'px' ),
				'range'      => array(
					'px' => array(
						'min' => 0,
						'max' => 32,
					),
				),
				'selectors'  => array( '{{WRAPPER}} .mdcwfb-root' => '--mdcwfb-radius: {{SIZE}}{{UNIT}};' ),
			)
		);
		$this->add_responsive_control(
			'padding',
			array(
				'label'      => esc_html__( 'Padding', 'md-codeworks-form-builder' ),
				'type'       => Controls_Manager::SLIDER,
				'size_units' => array( 'px' ),
				'range'      => array(
					'px' => array(
						'min' => 0,
						'max' => 80,
					),
				),
				'selectors'  => array( '{{WRAPPER}} .mdcwfb-root' => '--mdcwfb-padding: {{SIZE}}{{UNIT}};' ),
			)
		);
		$this->end_controls_section();
	}

	/**
	 * Prints the form through the shortcode.
	 *
	 * @param array $extra Extra shortcode attributes.
	 */
	protected function render_form( $extra ) {
		$settings = $this->get_settings_for_display();
		$form_id  = absint( $settings['form_id'] ?? 0 );
		if ( ! $form_id ) {
			echo '<div class="mdcwfb-notice">' . esc_html__( 'Choose a form in the widget settings.', 'md-codeworks-form-builder' ) . '</div>';
			return;
		}
		$args = array_merge(
			array(
				'id'         => $form_id,
				'title'      => $settings['form_title'] ?? '',
				'show_title' => 'yes' === ( $settings['show_title'] ?? 'yes' ) ? 'yes' : 'no',
			),
			$extra
		);
		echo \MDCWFB\Shortcode::render( $args ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Every part is escaped in Shortcode::render().
	}
}

/**
 * Inline form widget.
 */
class Elementor_Inline_Widget extends Elementor_Form_Widget_Base {

	/**
	 * Name.
	 *
	 * @return string
	 */
	public function get_name() {
		return 'mdcwfb_inline_form';
	}

	/**
	 * Title.
	 *
	 * @return string
	 */
	public function get_title() {
		return esc_html__( 'MD Form', 'md-codeworks-form-builder' );
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section(
			'section_content',
			array(
				'label' => esc_html__( 'Form', 'md-codeworks-form-builder' ),
				'tab'   => Controls_Manager::TAB_CONTENT,
			)
		);
		$this->register_form_controls();
		$this->end_controls_section();
		$this->register_style_controls();
	}

	/**
	 * Output.
	 */
	protected function render() {
		$this->render_form( array( 'display' => 'inline' ) );
	}
}

/**
 * Button that opens the form in a popup.
 */
class Elementor_Popup_Widget extends Elementor_Form_Widget_Base {

	/**
	 * Name.
	 *
	 * @return string
	 */
	public function get_name() {
		return 'mdcwfb_popup_form';
	}

	/**
	 * Title.
	 *
	 * @return string
	 */
	public function get_title() {
		return esc_html__( 'MD Form Popup', 'md-codeworks-form-builder' );
	}

	/**
	 * Icon.
	 *
	 * @return string
	 */
	public function get_icon() {
		return 'eicon-button';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section(
			'section_content',
			array(
				'label' => esc_html__( 'Form', 'md-codeworks-form-builder' ),
				'tab'   => Controls_Manager::TAB_CONTENT,
			)
		);
		$this->register_form_controls();
		$this->add_control(
			'button_text',
			array(
				'label'   => esc_html__( 'Button text', 'md-codeworks-form-builder' ),
				'type'    => Controls_Manager::TEXT,
				'default' => esc_html__( 'Open form', 'md-codeworks-form-builder' ),
			)
		);
		$this->add_responsive_control(
			'button_align',
			array(
				'label'     => esc_html__( 'Alignment', 'md-codeworks-form-builder' ),
				'type'      => Controls_Manager::CHOOSE,
				'options'   => array(
					'flex-start' => array(
						'title' => esc_html__( 'Left', 'md-codeworks-form-builder' ),
						'icon'  => 'eicon-text-align-left',
					),
					'center'     => array(
						'title' => esc_html__( 'Center', 'md-codeworks-form-builder' ),
						'icon'  => 'eicon-text-align-center',
					),
					'flex-end'   => array(
						'title' => esc_html__( 'Right', 'md-codeworks-form-builder' ),
						'icon'  => 'eicon-text-align-right',
					),
				),
				'selectors' => array( '{{WRAPPER}} .mdcwfb-root' => 'display: flex; justify-content: {{VALUE}};' ),
			)
		);
		$this->end_controls_section();
		$this->register_style_controls();
	}

	/**
	 * Output.
	 */
	protected function render() {
		$settings = $this->get_settings_for_display();
		$this->render_form(
			array(
				'display'     => 'modal',
				'button_text' => $settings['button_text'] ?? '',
			)
		);
	}
}
