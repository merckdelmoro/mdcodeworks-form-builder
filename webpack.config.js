/**
 * Build: @wordpress/scripts' webpack setup with the plugin's three entries.
 *
 *   build/admin/     the form builder (MD Forms › Edit Form) and the admin screens' styles
 *   build/block/     the "MD Form" block in the block editor (block.json is copied from src/block/)
 *   build/frontend/  the public form, loaded only on pages that show a form
 *
 * React and the WordPress packages (element, i18n, components) are not bundled: they come from
 * WordPress itself and are listed in each entry's index.asset.php.
 */
const path = require( 'path' );
const scriptsConfig = require( '@wordpress/scripts/config/webpack.config' );

// Newer @wordpress/scripts versions may export one config per module type.
const defaultConfig = Array.isArray( scriptsConfig ) ? scriptsConfig[ 0 ] : scriptsConfig;

module.exports = {
	...defaultConfig,
	entry: {
		'admin/index': path.resolve( __dirname, 'src/admin/index.jsx' ),
		'block/index': path.resolve( __dirname, 'src/block/index.jsx' ),
		'frontend/index': path.resolve( __dirname, 'src/frontend/index.jsx' ),
	},
	output: {
		...defaultConfig.output,
		filename: '[name].js',
		path: path.resolve( __dirname, 'build' ),
	},
	// Not minified, so the shipped JavaScript stays human-readable for review. The sources in
	// src/ ship with the plugin too (see "Source code and build" in readme.txt).
	optimization: {
		...defaultConfig.optimization,
		minimize: false,
	},
	performance: {
		...defaultConfig.performance,
		maxAssetSize: 1000000,
		maxEntrypointSize: 1000000,
	},
};
