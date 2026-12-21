# HANDOFF: MD Codeworks - Form Builder 3.1.0

Last updated: 2026-12-21. Status: **feature-complete, tested locally, ready for WordPress.org submission**
(WordPress.org username confirmed). Git remote: `github.com/merckdelmoro/mdcodeworks-form-builder` (public).

## 0a. Session 2026-12-21: MD Form block (version 3.1.0)

Added the `mdcwfb/form` block: inline form or popup button, live preview in the editor, transform from a
Shortcode block. New files: `includes/class-block.php`, `src/block/{block.json,index.jsx,shortcode.js}`,
`build/block/`. New read-only REST routes `mdcwfb/v1/forms` and `mdcwfb/v1/forms/{id}` for users with `edit_posts`.
No database change and no new npm packages. See "Block" in docs/DEVELOPMENT.md.

Verified on WordPress 7.2 with the zip installed: Plugin Check 2.2.0 clean in all four runs; form picker, preview,
shortcode transform, save and reload without block errors; inline form and popup on the page; no plugin assets on
a page without a form; REST refuses logged-out requests and does not return recipients or the reCAPTCHA secret.
Not tested: WordPress 6.6, classic themes, the site editor. No block screenshot in `.wordpress-org/` yet.
The zip has 47 files, about 305 KB.

## 0. Session 2026-12-21: directory review and documentation audit

The slug, folder, main file and text domain changed from `mdcodeworks-form-builder` to
**`md-codeworks-form-builder`** (owner's decision). The repository name keeps the old spelling. The `mdcwfb`
prefix, shortcodes, options, table and saved data did not change.

Why: WordPress.org derives the slug from the plugin name, which gives `md-codeworks-form-builder`. Its upload
scan would have listed a text domain mismatch for every translated string. Local checks passed only because
they used the folder name as the slug.

Also fixed:

- `Requires at least` 6.5 to 6.6: the build depends on `react-jsx-runtime`, which WordPress 6.5 does not have,
  so forms and the builder would not have loaded there.
- `Plugin URI` pointed to a WordPress.org page that does not exist yet; it is now the GitHub repository.
- `uninstall.php` left forms in the Trash behind (`post_status` `any` skips them).
- The date help text in the builder showed `2027–03–31` with en dashes, a format the field rejects.
- `tools/plugin-zip.mjs` stops when the version numbers disagree.
- `.gitattributes` forces LF, so the zip does not depend on the computer that builds it.
- Documentation: legacy forms are converted, not copied; uploaded files get a random prefix, not a random name;
  setting names, field options and reCAPTCHA disclosure now match the code.

Sites that installed a 3.0.0 zip built before this change have the plugin in the old folder. Deactivate that
copy before activating the new one: both define the same constants and classes. Data is shared, so nothing is
lost, but do not delete the old copy while the "Delete all forms..." setting is on.

Verified on 2026-12-21 with the final zip installed on the test site: Plugin Check 2.2.0 reports no errors in
all four runs (default, experimental with all categories, runtime, and the options WordPress.org uses at
upload). In headless Chrome: the form renders and shows step validation, an empty submission returns 422, a
valid one is saved, the builder loads and accepts a new field, Entries and Settings open. The uninstall query
finds a trashed form. Not re-run: a full uninstall, the legacy import, uploads, Elementor, WordPress 6.6 itself.

On the test site the old folder `mdcodeworks-form-builder` is still installed but inactive.
Merged into `main`.

## 1. Objective and requirements

Starting point: "Merck React Form Builder for Elementor" 2.2.0 (slug `merck-react-form-builder`). Requested:

1. Analyze the plugin.
2. Rename to **MD Codeworks - Form Builder**; slug and text domain (since 2026-12-21) `md-codeworks-form-builder`.
3. Add **Date**, **Time** and **Calendar** fields.
4. Redesign admin and front end.
5. Generate WordPress.org icon, banner and demo screenshots.
6. Write handoff, documentation and instructions.
7. Pass WordPress Plugin Check; apply review lessons from the "Wordpress Carousel" project.
8. (Later request) Move the Google reCAPTCHA site key and secret key out of each form into the
   general plugin settings.

## 2. Completed

All eight items are done.

- **Rename and restructure**: new main file, `MDCWFB` namespace and prefixes everywhere (details in
  docs/DEVELOPMENT.md). Trademarks ("Merck", "for Elementor") removed from the name. Version 3.0.0.
- **Legacy migration**: on activation, `merck_form` posts are converted to
  `mdcwfb_form` (same IDs) and `{prefix}merck_rfb_entries` rows are copied into the new table, once; `[merck_form]` keeps working after an import.
- **New fields**: Date (native picker), Time (slot list or native input), Calendar (inline month grid with
  keyboard support). Rules: earliest/latest date (`today`, `+N`, `-N`, `YYYY-MM-DD`, site timezone), block
  weekends, blocked dates, earliest/latest time, step in minutes. Rules run in the browser
  (`src/shared/rules.js`) **and** on the server (`includes/class-fields.php`).
- **Redesign**: React builder with Build / Settings / Preview tabs, field palette, steps, field cards,
  conditional logic, repeater sub-fields; front end with step progress, choice cards, drag-and-drop uploads,
  success screen, accessible popup (focus trap, Escape, bottom sheet on phones); Entries list/view/edit,
  CSV export; Settings page.
- **reCAPTCHA keys are global** (latest request): site key + secret key live in **MD Forms › Settings**
  (`mdcwfb_settings[recaptcha_site_key|recaptcha_secret_key]`). Each form keeps only the
  "Use Google reCAPTCHA v2" toggle, and its Settings tab shows an info notice (keys ready) or a warning with a
  link to the settings page (keys missing). The secret is never printed back (empty field keeps it; a
  "Remove the saved secret key" checkbox clears it). One-time migration `Installer::move_recaptcha_keys()`
  moves existing per-form keys (and legacy-plugin keys) into the settings.
- **Security fixes** over the original: recipients and reCAPTCHA secret no longer printed in pages; private
  uploads with random-prefixed names, `.htaccess` deny and a nonce+capability download handler; server-side validation
  per field type; CSV formula-injection guard; nonces and capability checks on every handler.
- **WordPress.org assets** in `.wordpress-org/` (icon SVG/128/256, banners 772×250 and 1544×500,
  screenshots 1–8 matching readme captions), generated by `npm run assets`.
- **Docs**: `readme.txt`, `docs/USER-GUIDE.md`, `docs/DEVELOPMENT.md`, `docs/WPORG-SUBMISSION.md`, this file.
- **Release zip**: `dist/md-codeworks-form-builder.zip` (40 files, about 283 KB), git-ignored; rebuild with
  `npm run plugin-zip`.

## 3. Files

Created: `md-codeworks-form-builder.php`, `includes/class-{installer,fields,uploads,submission,shortcode,settings}.php`,
`includes/integrations/class-elementor.php`, `includes/integrations/class-elementor-widgets.php`,
`assets/js/admin-ui.js`, `src/shared/rules.js`, `src/frontend/{form,fields,icons}.jsx`,
`src/frontend/style.scss`, `src/admin/{model.js,field-editor.jsx,style.scss}`, `tools/plugin-zip.mjs`,
`tools/render-assets.mjs`, `tools/asset-src/{icon.svg,banner.html}`, `.wordpress-org/*`, `.distignore`,
`.gitignore`, `languages/index.php`, `docs/*`, `HANDOFF.md`.

Rewritten: `includes/class-{plugin,cpt,entries,admin}.php`, `src/admin/index.jsx`, `src/frontend/index.jsx`,
`uninstall.php`, `readme.txt`, `LICENSE.txt` (header), `package.json`, `webpack.config.js`, `build/`.

Deleted: `merck-react-form-builder.php`, `includes/class-ajax.php`, `includes/class-elementor-widget.php`,
`src/frontend/Recaptcha.jsx`, old SCSS, old `build/`. A backup of the original plugin is in the session
scratchpad (`C:\Users\merck\AppData\Local\Temp\claude\s\330137328466\scratchpad\legacy-original\`), which
may be cleared by the OS; the original 2.2.0 release is the authoritative copy.

## 4. Key decisions

- **Ship `src/` and build config, unminified build** (Carousel review, guideline 4).
- **DB version stored only after the table exists** (Carousel review).
- **Public config is whitelisted** (`CPT::public_config`), never the raw form config.
- **reCAPTCHA keys global, toggle per form**: one key pair per site is how Google keys are normally used;
  avoids secrets in every form's meta and in the builder's JS state. If forms had different key pairs before,
  only the first (lowest form ID) is kept; documented.
- **Every entry saved even if email fails**; 500 only when both fail.
- **No IP/user agent stored by default** (privacy); uninstall keeps data unless the setting is on.
- Elementor is optional; the shortcode is the core rendering path.

## 5. Dependencies and configuration

- Runtime: WordPress 6.6+, PHP 7.4+ (tested on WordPress 7.2, PHP 8.4). No PHP dependencies.
- Dev: Node 22+, `@wordpress/scripts` 38, `@wordpress/components` 45, `@wordpress/element`, `@wordpress/i18n`,
  `adm-zip` (zip tool), `puppeteer-core` 26 (asset renderer; uses installed Chrome/Edge or `CHROME_PATH`).
- Asset renderer env vars (optional): `MDCWFB_SITE`, `MDCWFB_USER`, `MDCWFB_PASS`; otherwise reads
  `docs/testing/test-site.local.txt` (git-ignored; never shipped).

## 6. Database and API

- Table `{prefix}mdcwfb_entries` (schema in docs/DEVELOPMENT.md), `MDCWFB_DB_VERSION` 1.0.0.
- Options: `mdcwfb_settings`, `mdcwfb_db_version`, `mdcwfb_legacy_imported`, `mdcwfb_recaptcha_moved`.
- Post type `mdcwfb_form`, meta `_mdcwfb_config` (no reCAPTCHA keys any more, only `enableRecaptcha`).
- AJAX `mdcwfb_submit`; admin-post `mdcwfb_download`, `mdcwfb_export_entries`, `mdcwfb_update_entry`,
  `mdcwfb_delete_entry`. Hooks: `mdcwfb_submission_values`, `mdcwfb_email`, `mdcwfb_after_submission`,
  `mdcwfb_entries_capability`.
- External call: Google reCAPTCHA (`api.js` in the browser, `siteverify` from the server) only when keys are
  saved and the form turns it on. Disclosed in readme "External services".

## 7. Tests performed (actual results)

These ran on 2026-12-19, before the slug change. Section 0 lists what was re-run on 2026-12-21.

On the local Studio site (section 11), plugin installed **from the final zip**:

- Plugin Check: default, `--include-experimental` with all categories, and runtime checks
  (`--require=./wp-content/plugins/plugin-check/cli.php`): **"No errors found"** on all three, re-run after
  the reCAPTCHA change.
- Front end (browser): step validation messages; calendar blocks past days and weekends; time slot select;
  conditional "Office address" field appears for "In person"; booking submitted, success screen shown.
- Server (curl): weekend, past date, wrong time step, time after max, invalid option, `.php` upload, more than
  max files, repeater required sub-field: all rejected with 422 and correct messages; bad nonce rejected; PDF
  upload accepted and stored privately; logged-out download returns 400; entries page redirects to login.
- Admin: builder loads; editing Calendar date rules and blocked dates, then Update, saved correctly
  (verified in post meta); entries list, entry view with file link (download returned `application/pdf`),
  CSV export (UTF-8 BOM, `'` prefix on `+1 555...`).
- reCAPTCHA move: per-form keys migrated to settings and stripped from the form; page HTML contains the site
  key but **not** the secret or recipient; submit without token → 403 "Please confirm that you are not a
  robot."; with token (Google test keys) → success; forms with reCAPTCHA off unaffected; settings save with
  empty secret keeps it; "Remove the saved secret key" clears it; builder notice switches between warning
  and info. Test keys were removed and the demo form reset afterwards.
- Bugs found and fixed during testing: empty checkbox group rejected as invalid; infinite recursion in the
  `upload_dir` filter (fatal on any upload); PHP 8.4 `fputcsv` deprecation; popup bottom sheet not anchored
  on phones; Preview title shrunk by core `#poststuff h2`.
- `npm run build`: compiles. `debug.log`: no plugin errors after the fixes.

Not tested: real email delivery (`wp_mail` on Studio has no mail server), Elementor widgets (Elementor not
installed), multisite network activation, Nginx (no `.htaccess`), RTL, screen readers beyond keyboard/ARIA
review, browsers other than Chrome.

## 8. Outstanding issues and known limitations

- WordPress.org username `merckdelmoro` (`Contributors`, `Author`, `Author URI`) **confirmed by the owner on 2026-12-19**.
  Donate link (paypal.me/MDelMoro) carried over from the original plugin; not separately confirmed.
- JS lint (`npm run lint:js`, which covers `src/` only): 74 remaining (56 errors, 18 warnings), all style rules: JSDoc param types, translator-comment
  placement, `no-nested-ternary`, `no-alert` (confirm dialog). No functional
  rule failures. SCSS lint: 5 (line length, `clip` in the screen-reader-only class).
- Private uploads on **Nginx** need a server rule (documented in readme FAQ).
- Forms that used **different** reCAPTCHA key pairs before 3.0.0 now share the first pair found.
- `languages/` has no `.pot` yet; run `npm run make-pot` (needs WP-CLI) if a bundled POT is wanted
  (WordPress.org translations do not need it).

## 9. Unfinished

Nothing requested is unfinished. The WordPress.org submission itself is the owner's step
(docs/WPORG-SUBMISSION.md).

## 10. Next steps

1. Optionally confirm the donate link (section 8).
2. Optionally test with Elementor installed and with a real SMTP mailer.
3. Submit `dist/md-codeworks-form-builder.zip` at https://wordpress.org/plugins/developers/add/.
4. After approval: SVN `trunk/`, `tags/3.1.0`, `.wordpress-org/*` into `assets/` (commands in docs/WPORG-SUBMISSION.md).
5. Optional: delete the Studio test site when no longer needed (it is throwaway).

## 11. Commands and environment

```powershell
npm install
npm run build
npm run plugin-zip
npm run assets
```

Test site: `C:\Users\merck\Studio\mdcwfb-test`, http://localhost:8883 (WordPress Studio, WordPress 7.2,
PHP 8.4, debug log on). Login in `docs/testing/test-site.local.txt`. Demo content from
`docs/testing/seed-demo.php` (forms 4 "Book an Appointment", 5 "Contact Us", 6 "Event Registration", page `/book/`).

```powershell
$studio = "$env:LOCALAPPDATA\studio_app\bin\studio.bat"
& $studio wp --path "C:\Users\merck\Studio\mdcwfb-test" plugin check md-codeworks-form-builder
```

Install a new zip on the test site: copy it into the site folder, then
`& $studio wp --path "C:\Users\merck\Studio\mdcwfb-test" plugin install <zip> --force`.

## 12. Context for the next agent

- `CPT::sanitize_config()` is the single gate for form config; anything added to the builder must be added there,
  in `Fields::sanitize_definition()` and (for front-end use) in `CPT::public_config()`.
- Date/time rules are duplicated in `src/shared/rules.js` and `includes/class-fields.php`; change both together.
- Admin CSS depends on the front-end CSS (Preview tab); keep admin selectors scoped under `.mdcwfb-wrap`.
- After changing `src/`, run `npm run build` and rebuild the zip; `build/` is shipped.
- Re-run all four Plugin Check commands (docs/DEVELOPMENT.md) on the plugin installed from the zip before any release.
