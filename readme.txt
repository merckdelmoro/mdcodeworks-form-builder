=== MD Codeworks - Form Builder ===
Contributors: merckdelmoro
Donate link: https://paypal.me/MDelMoro
Tags: form builder, contact form, booking form, calendar, elementor
Requires at least: 6.6
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 3.1.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Build multi-step forms with date, time and calendar fields, conditional logic, repeaters and private file uploads. Entries are saved and emailed.

== Description ==

MD Codeworks - Form Builder is a visual form builder for contact, quote, booking and application forms. Build the form in a clean drag-and-drop builder, preview it, and place it anywhere with a block, a shortcode or an Elementor widget. Every entry is saved in WordPress and can be emailed to you.

= Fields =

* **Basic**: text, email, phone, number and paragraph.
* **Choices**: dropdown, radio buttons and checkboxes, shown as large, easy-to-tap options.
* **Date**: a date input with earliest and latest dates (fixed dates, "today" or "today + N days"), weekends and blocked dates.
* **Time**: a list of time slots between an earliest and a latest time, every 5 to 120 minutes, or free entry.
* **Calendar**: an inline month calendar for bookings and appointments. Past days, weekends and blocked dates (holidays, fully booked days) are greyed out. Works with the keyboard.
* **File upload**: drag and drop, several files, allowed file types. Files are stored privately.
* **Repeater**: rows of sub-fields that visitors can add, for example guests or line items.

= Builder =

* Field palette, drag-and-drop or arrow sorting, duplicate and delete.
* **Steps**: split long forms into steps with a progress indicator. Steps whose fields are all hidden are skipped.
* **Conditional logic**: show a field only when other fields match (is, is not, contains, is filled in, is empty).
* Half-width fields, help text, placeholders, required fields and hidden labels.
* **Preview** tab with desktop and mobile widths.
* Per-form email settings: several recipients, subject, Reply-To set to the visitor's email, and uploaded files as attachments.

= Entries =

* Every submission is saved under **MD Forms › Entries**, with an unread counter.
* Search, read, edit and delete entries; download files; export a form's entries as CSV.

= Display =

* **Block**: the *MD Form* block shows a form inline or as a button that opens a popup, with a preview in the block editor.
* **Shortcode**: `[mdcwfb_form id="123"]` for an inline form, or `[mdcwfb_form id="123" display="modal" button_text="Book now"]` for a button that opens the form in a popup.
* **Elementor**: the *MD Form* and *MD Form Popup* widgets, with colour, corner radius and padding controls (when Elementor is active).
* The form follows your theme's font. Colours can be changed with CSS custom properties (see FAQ).
* The script and styles load only on pages that show a form.

= Built for visitors =

* Accessible: labelled fields, error messages announced to screen readers, keyboard calendar, focus kept inside the popup, and reduced motion respected.
* Responsive: two-column layouts collapse on phones, and the popup becomes a bottom sheet.
* Validation in the browser for instant feedback, and again on the server.

= Spam protection and privacy =

* A hidden honeypot field on every form.
* Optional Google reCAPTCHA v2: enter your keys once in **MD Forms › Settings**, then turn it on for the forms that need it (see "External services").
* Visitors' IP addresses are **not** stored unless you turn this on in **MD Forms › Settings**.
* Uploaded files are stored in a protected folder with a random prefix in each file name, and only administrators can download them from the entry. They are also attached to the notification email unless you turn off "Attach uploaded files" for the form.

== External services ==

This plugin can connect to **Google reCAPTCHA** to tell people from bots. It is off by default. It is used only after you enter your own keys in **MD Forms › Settings**, and only on forms where you turn on "Use Google reCAPTCHA v2".

* When a visitor opens such a form, their browser loads the reCAPTCHA script from `https://www.google.com/recaptcha/api.js`. Google receives the visitor's IP address, browser data and their interaction with the reCAPTCHA widget.
* When the form is sent, your server sends the reCAPTCHA response token and your secret key to `https://www.google.com/recaptcha/api/siteverify` to check it. The visitor's answers are not sent. As with any request WordPress makes, Google also sees your server's IP address and your site's address.

The service is provided by Google: [Terms of Service](https://policies.google.com/terms), [Privacy Policy](https://policies.google.com/privacy), [reCAPTCHA](https://developers.google.com/recaptcha). No other external service is used.

== Installation ==

1. Install the plugin from **Plugins › Add New**, or upload the `md-codeworks-form-builder` folder to `/wp-content/plugins/`.
2. Activate it. The plugin creates its entries table on activation.
3. Go to **MD Forms › Add New Form**, add fields from the palette, and set the email under the **Settings** tab.
4. Click **Publish**.
5. Add the **MD Form** block to a page and choose the form. In other editors, use the shortcode from the "Display this form" box, or the Elementor widgets.

== Frequently Asked Questions ==

= Do I need Elementor? =

No. Use the **MD Form** block in the block editor, or the shortcode in any theme and editor. The Elementor widgets appear only when Elementor is active.

= Can I turn an existing shortcode into a block? =

Yes. Select the Shortcode block that holds one `[mdcwfb_form]` shortcode and transform it to **MD Form**.

= How do I make a booking form? =

Add a **Calendar** field and set the earliest date to `today` (or `+1` to start tomorrow), turn on "Block weekends" if needed, and list holidays under "Blocked dates". Then add a **Time** field with your opening hours and an interval such as 30 minutes.

= What can I enter as earliest and latest date? =

Leave it empty for no limit, enter `today`, a number of days from today such as `+7` or `-1`, or a fixed date such as `2027-03-31`. The dates are worked out in your site's time zone when a form is sent.

= How do I add Google reCAPTCHA? =

Create a reCAPTCHA v2 "I'm not a robot" checkbox key pair at [google.com/recaptcha/admin](https://www.google.com/recaptcha/admin). Enter the site key and secret key in **MD Forms › Settings**; all forms share them. Then open a form, go to its **Settings** tab and turn on **Use Google reCAPTCHA v2**. The secret key is never shown again or sent to visitors.

= Where are the entries? =

Under **MD Forms › Entries**. Pick a form at the top. Entries are kept even if sending the email fails.

= Emails are not arriving. =

The plugin sends email with WordPress' `wp_mail()`. Many hosts need an SMTP plugin for reliable delivery. Your entries are saved either way.

= Where are uploaded files stored? Are they public? =

In `wp-content/uploads/mdcwfb-private/`, with a random prefix in each file name and an `.htaccess` file that blocks direct access on Apache. On Nginx, add a rule that denies access to that folder. Administrators download files from the entry screen.

= Can I change the colours? =

Yes. In Elementor, use the widget's Style tab. Elsewhere, add CSS such as:

`.mdcwfb-root { --mdcwfb-accent: #0f766e; --mdcwfb-radius: 6px; }`

Available properties: `--mdcwfb-accent`, `--mdcwfb-accent-contrast`, `--mdcwfb-surface`, `--mdcwfb-text`, `--mdcwfb-muted`, `--mdcwfb-field-bg`, `--mdcwfb-field-line`, `--mdcwfb-radius` and `--mdcwfb-padding`.

= Who can see entries? =

Administrators (`manage_options`). Developers can change the capability with the `mdcwfb_entries_capability` filter.

= Are there hooks for developers? =

* `mdcwfb_submission_values` (filter): the values before they are saved and emailed.
* `mdcwfb_email` (filter): recipient, subject, message, headers and attachments of the notification email.
* `mdcwfb_after_submission` (action): runs after an entry was saved.
* `mdcwfb_entries_capability` (filter): the capability needed for the Entries screens.

= I used "Merck React Form Builder for Elementor" before. =

That is this plugin's earlier name. On activation, its forms are converted to this plugin's forms and its entries are copied, once. The converted forms no longer appear in the old plugin, so back up your database first and deactivate the old plugin afterwards. The old `[merck_form]` shortcode then keeps working on those sites. Uploaded files stay where they were and can still be downloaded from the entries.

= What happens to my data when I delete the plugin? =

Nothing is deleted unless you turn on "Delete all forms, entries and uploaded files when the plugin is deleted" in **MD Forms › Settings**.

== Screenshots ==

1. The form builder: field palette, steps and field cards.
2. Calendar field settings: earliest and latest dates, weekends and blocked dates.
3. Form settings: email notification, messages and spam protection.
4. The Preview tab, at desktop and mobile widths.
5. A multi-step booking form with the calendar and time slots on the site.
6. A form in a popup on a phone.
7. Entries: search, unread markers and CSV export.
8. An entry with its values and files.

== Source code and build ==

The JavaScript and CSS in `build/` are compiled (not minified) from the sources that ship with the plugin in the `src/` folder:

* `src/admin/` builds `build/admin/`: the form builder and the styles of the plugin's admin screens.
* `src/block/` builds `build/block/`: the MD Form block in the block editor.
* `src/frontend/` builds `build/frontend/`: the form shown on the site.
* `src/shared/` holds the field rules used by all of them.

`assets/js/admin-ui.js` is plain JavaScript and is not compiled.

The build tools ship with the plugin as well: `package.json`, `package-lock.json`, `webpack.config.js` and `tools/plugin-zip.mjs`. The build uses `@wordpress/scripts` (webpack). To regenerate `build/`, with Node.js 22 or newer, run these in the plugin folder:

`npm install`
`npm run build`

== Support the plugin ==

MD Codeworks - Form Builder is free. If it saves you time, you can [buy me a coffee through PayPal](https://paypal.me/MDelMoro). Thank you!

== Changelog ==

= 3.1.0 =
* New: the MD Form block, inline or as a popup button, with a preview in the block editor. Shortcode blocks can be transformed into it.

= 3.0.0 =
* New name: MD Codeworks - Form Builder (slug and text domain `md-codeworks-form-builder`).
* New: Date, Time and Calendar fields with date limits, weekends, blocked dates and time slots.
* New: redesigned builder with a field palette, Build, Settings and Preview tabs, duplicate, half-width fields and help text.
* New: redesigned form with step indicator, choice cards, drag-and-drop uploads, success screen and an accessible popup.
* New: redesigned Entries screens with search, pagination, unread markers, CSV export and file downloads.
* New: Settings page (store IP addresses, Google reCAPTCHA keys shared by all forms, delete data on uninstall), honeypot, Reply-To header, several recipients.
* Security: the reCAPTCHA secret key and recipient address are no longer printed in the page; uploads are stored privately; all values are validated on the server by field type.
* Forms and entries from the previous name are imported automatically (forms are converted, entries are copied). reCAPTCHA keys saved on a form are moved to MD Forms › Settings.

== Upgrade Notice ==

= 3.1.0 =
Adds the MD Form block for the block editor.

= 3.0.0 =
New name, Date, Time and Calendar fields, and a redesigned builder and form. Forms and entries are imported automatically.
