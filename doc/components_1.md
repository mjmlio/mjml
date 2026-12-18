## Components

Components are the core of MJML. A component is an abstraction of a more complex responsive HTML layout. It exposes attributes, enabling you to create bespoke styling.

MJML comes out of the box with a set of standard components to help you easily build your first templates without having to reinvent the wheel.

For instance, the `mj-button` component is, on the inside, a complex HTML layout:

```html
<!-- MJML -->
<mj-button href="#"> Hello There! </mj-button>

<!-- HTML -->
<table
  cellpadding="0"
  cellspacing="0"
  style="border:none;border-radius:3px;"
  align="center"
>
  <tr>
    <td
      style="background-color:#414141;border-radius:3px;color:#ffffff;cursor:auto;"
      align="center"
      valign="middle"
      bgcolor="#414141"
    >
      <a
        class="mj-content"
        href="#"
        style="display:inline-block;text-decoration:none;background-color:#414141;border:1px solid #414141;border-radius:3px;color:#ffffff;font-size:13px;font-weight:bold;padding:15px 30px;"
        target="_blank"
      >
        Hello There!
      </a>
    </td>
  </tr>
</table>
```

### Modifiers

Modifiers allow you to override supported attributes for a specific rendering context, for example dark-mode, without changing the base style.

Where supported, you can use the same attribute name with a modifier suffix: `attribute--modifier="value"`.

The base attribute remains the default, and MJML generates additional conditional CSS rules for the modifier so styles are applied only when that condition matches.

All supported modifier attributes are listed for each component.

<div class="alert alert-note" role="alert">
  <p>Note</p>
  <p>Unsafe modifier values are omitted and reported as validation errors. This safety check also applies when validation is skipped. CSS comments, unbalanced CSS syntax, and unsafe template expressions are also rejected. Background URLs are escaped for CSS strings; semicolons and braces remain supported within them.</p>

  <p>Template variables such as <code>{{this}}</code> can still be used in modifier values. Custom template delimiters can be <a href="https://documentation.mjml.io/#inside-node-js">configured with <code>templateSyntax</code></a>. Expressions that cannot safely be preserved in the generated CSS, such as a URL expression containing a double quote, backslash, or line break, are rejected. </p>
</div>

<div class="alert alert-warning" role="alert">
  <p>Warning</p>
  <p>MJML cannot validate values substituted later by a template engine: those values must be safe for their CSS context, and untrusted URL components must be URL-encoded.</p>
</div>

### Dark mode

Dark mode styles apply when the email client matches a dark color-scheme context (via `@media (prefers-color-scheme: dark)`). MJML compiles `--dark` attributes into class-based rules inside that media query. 

Example: `color="#111111" color--dark="#ffffff"` keeps dark text by default and switches to light text when dark mode styles are active.

For additional image compatibility in some versions of Outlook, you can add `support-dark-mode-image="outlook"`. This generates additional CSS to handle the image change in those clients.

<div class="alert alert-note" role="alert">
  <p>Note</p>
  <p>All <code>--dark</code> modifier attributes require <code>support-dark-mode="true"</code> to be set on the <code>&lt;mjml&gt;</code> tag to work effectively in all supported clients.</p>
</div>

#### Forcing light mode in Gmail apps

The Gmail apps apply their own color changes in dark mode, which `--dark` styles cannot control. Adding `gmail-force-light-mode="true"` to the `<mjml>` tag changes the `color-scheme` meta tag to `light only`, which forces light mode in the Gmail apps.

<div class="alert alert-note" role="alert">
  <p>Note</p>
  <p>This functionality only applies to messages received through Google accounts (Gmail and Google Workspace). It does not apply to third-party email accounts accessed through the Gmail apps.</p>
</div>

When used together with `support-dark-mode="true"`, the `:root` CSS and `--dark` styles are still output, so dark mode continues to work in email clients that support them.

```xml
<mjml support-dark-mode="true" gmail-force-light-mode="true">
```

`--dark` attributes will not display in the Gmail apps when `gmail-force-light-mode="true"` is set.

### Which email clients/versions are supported?

For full details of component support, [please visit our support matrix](https://mjml.io/compatibility).

### mjml

An MJML document starts with an `mjml` tag. It can contain only `mj-head` and `mj-body` tags. Both have the same purpose of `head` and `body` in a HTML document.

#### Attributes

| attribute               | accepts | description                                                                                                                                                                                              | default value |
| ----------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| dir                     | string  | adds a `dir` attribute in the `html` and `body > div` tags                                                                                                                                               | `auto`        |
| gmail-force-light-mode  | boolean | setting to `true` will set the `color-scheme` `<meta>` tag to `light only` to force light mode in Gmail apps. Can be combined with `support-dark-mode`                                                     | `false`       |
| lang                    | string  | adds a `lang` attribute in the `html` and `body > div` tags                                                                                                                                              | `und`         |
| support-dark-mode       | boolean | setting to `true` will add `<meta>` tags and `:root` CSS to enable support                                                                                                                               | `false`       |
| support-outlook-classic | boolean | setting to `false` will remove all Outlook specific code when compiled to HTML                                                                                                                           | `true`        |
| owa                     | string  | if set to `desktop`, this will force the desktop version for older (self-hosted) versions of Outlook.com that don't support media queries (cf. [this issue](https://github.com/mjmlio/mjml/issues/2241)) | `none`        |

#### Right-to-left content

For an email that is entirely right-to-left, set `direction="rtl"` on `mjml`. This mirrors the component defaults: left and right alignment, and the left and right values of four-value padding. Columns are laid out right to left and their gutters are mirrored to match. Values you set yourself, including through `mj-attributes` or `mj-class`, are not changed. The previous `dir` attribute remains supported for existing templates; when both are set, `direction` takes precedence.

`direction="auto"` is resolved by the email client, not by MJML, so it does not change the compiled output. Defaults stay left-aligned and gutters are calculated for left-to-right. For right-to-left layouts, set `direction="rtl"` explicitly.

To mix directions within one email, set `direction` on `mj-accordion`, `mj-button`, `mj-carousel`, `mj-column`, `mj-hero`, `mj-image`, `mj-navbar`, `mj-social`, `mj-table` or `mj-text`:

- On a content component, `direction` sets its text direction and mirrors its default alignment.
- On `mj-column` or `mj-hero`, `direction` sets the text direction of everything inside it and mirrors the forced alignment of its children, the same way `<mjml direction="rtl">` does. A child that sets its own align keeps that value.


### mj-head

Contains components related to the document head such as style and meta elements (see [head components](#standard-head-components)).
