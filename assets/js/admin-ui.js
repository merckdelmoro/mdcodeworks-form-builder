/**
 * MD Codeworks - Form Builder: small helpers for the plugin's admin screens.
 * Plain JavaScript, not compiled.
 *
 * - [data-mdcwfb-copy]: copies the attribute's text to the clipboard.
 * - [data-mdcwfb-confirm]: asks for confirmation before following a link.
 * - .mdcwfb-shortcode-input: selects its text on focus.
 */
( function () {
	'use strict';

	var __ = window.wp && window.wp.i18n ? window.wp.i18n.__ : function ( text ) {
		return text;
	};

	function flash( button, label ) {
		var original = button.getAttribute( 'data-mdcwfb-label' ) || button.innerHTML;
		button.setAttribute( 'data-mdcwfb-label', original );
		button.classList.add( 'is-copied' );
		button.setAttribute( 'aria-label', label );
		window.setTimeout( function () {
			button.classList.remove( 'is-copied' );
			button.removeAttribute( 'aria-label' );
		}, 1600 );
	}

	document.addEventListener( 'click', function ( event ) {
		var copy = event.target.closest( '[data-mdcwfb-copy]' );
		if ( copy ) {
			event.preventDefault();
			var text = copy.getAttribute( 'data-mdcwfb-copy' );
			if ( navigator.clipboard && window.isSecureContext ) {
				navigator.clipboard.writeText( text ).then( function () {
					flash( copy, __( 'Copied!', 'md-codeworks-form-builder' ) );
				} );
			} else {
				var area = document.createElement( 'textarea' );
				area.value = text;
				document.body.appendChild( area );
				area.select();
				document.execCommand( 'copy' );
				document.body.removeChild( area );
				flash( copy, __( 'Copied!', 'md-codeworks-form-builder' ) );
			}
			return;
		}

		var confirmLink = event.target.closest( '[data-mdcwfb-confirm]' );
		if ( confirmLink && ! window.confirm( confirmLink.getAttribute( 'data-mdcwfb-confirm' ) ) ) {
			event.preventDefault();
		}
	} );

	document.addEventListener( 'focusin', function ( event ) {
		if ( event.target.classList && event.target.classList.contains( 'mdcwfb-shortcode-input' ) ) {
			event.target.select();
		}
	} );
} )();
