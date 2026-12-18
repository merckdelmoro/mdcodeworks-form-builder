// Builds mdcodeworks-form-builder.zip: the files WordPress runs, plus the human-readable sources
// (src/) and the build configuration needed to regenerate build/ (WordPress.org guideline 4).
// `npm run plugin-zip` runs the build first, then this script.
//
// Everything that goes into the zip is listed in INCLUDE; anything else stays on your computer.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AdmZip from 'adm-zip';

const ROOT = path.resolve(
	path.dirname( fileURLToPath( import.meta.url ) ),
	'..'
);
const SLUG = 'mdcodeworks-form-builder';
const OUT = path.join( ROOT, 'dist', `${ SLUG }.zip` );

/** Files and folders shipped in the plugin. */
const INCLUDE = [
	'mdcodeworks-form-builder.php',
	'uninstall.php',
	'readme.txt',
	'LICENSE.txt',
	'includes',
	'assets',
	'build',
	'languages',
	// Sources and build tools for build/ (see "Source code and build" in readme.txt).
	'src',
	'tools/plugin-zip.mjs',
	'package.json',
	'package-lock.json',
	'webpack.config.js',
];

/** Never shipped, even inside an included folder. */
const SKIP = [
	/(^|\/)node_modules(\/|$)/,
	/(^|\/)\.[^/]+$/,
	/(^|\/)Thumbs\.db$/i,
	/\.map$/i,
	/\.log$/i,
];

/** These must exist, or the zip would not work. */
const REQUIRED = [
	'mdcodeworks-form-builder.php',
	'readme.txt',
	'LICENSE.txt',
	'build/admin/index.js',
	'build/admin/index.asset.php',
	'build/admin/style-index.css',
	'build/frontend/index.js',
	'build/frontend/index.asset.php',
	'build/frontend/style-index.css',
	'src/admin/index.jsx',
	'src/frontend/index.jsx',
	'package.json',
	'webpack.config.js',
];

const missing = REQUIRED.filter(
	( file ) => ! fs.existsSync( path.join( ROOT, file ) )
);
if ( missing.length ) {
	console.error(
		`Missing ${ missing.join( ', ' ) }. Run "npm run build" first.`
	);
	process.exit( 1 );
}

const files = [];
const walk = ( rel ) => {
	const abs = path.join( ROOT, rel );
	if ( ! fs.existsSync( abs ) ) {
		return;
	}
	if ( fs.statSync( abs ).isDirectory() ) {
		for ( const name of fs.readdirSync( abs ).sort() ) {
			walk( `${ rel }/${ name }` );
		}
	} else if ( ! SKIP.some( ( rule ) => rule.test( rel ) ) ) {
		files.push( rel );
	}
};
INCLUDE.forEach( walk );

fs.mkdirSync( path.dirname( OUT ), { recursive: true } );
const zip = new AdmZip();
for ( const rel of files ) {
	zip.addFile(
		`${ SLUG }/${ rel }`,
		fs.readFileSync( path.join( ROOT, rel ) )
	);
}
fs.rmSync( OUT, { force: true } );
zip.writeZip( OUT );

const size = fs.statSync( OUT ).size;
console.log(
	`dist/${ SLUG }.zip: ${ files.length } files, ${ ( size / 1024 ).toFixed( 0 ) } KB`
);
for ( const rel of files ) {
	console.log( `  ${ rel }` );
}
