### mj-section

Sections are rows within your email. They will be used to structure the layout.

```xml
<mjml>
  <mj-body>
    <mj-section full-width="full-width" background-color="red">
      <mj-section-header>
        <mj-text>Section heading</mj-text>
      </mj-section-header>
      <mj-column>
        <mj-text>Column content</mj-text>
      </mj-column>
      <mj-section-footer>
        <mj-button href="https://example.com">Call to action</mj-button>
      </mj-section-footer>
    </mj-section>
  </mj-body>
</mjml>
```

The `full-width` attribute will be used to manage the background width. Setting it will change the width of the section from the default 600px to 100%.

An optional `mj-section-header` and `mj-section-footer` can add content before and after the section's columns. Each spans the section's width and can contain the same components as `mj-column`, including `mj-raw`. Only one of each is allowed; the header must precede the columns and the footer must follow them. Without either tag, section output is unchanged.

<div class="alert alert-note" role="alert">
  <p>Note</p>
  <p>To invert the order in which columns display in the desktop view, first setup your columns in the order you want them to appear stacked in the mobile view and then add <code>column-order="rtl"</code> to the <code>mj-section</code> tag.</p>
</div>

<div class="alert alert-caution" role="alert">
  <p>Caution</p>
  <p><code>mj-section</code> tags cannot nest in other <code>mj-section</code> tags</p>
</div>

<div class="alert alert-important" role="alert">
  <p>Important</p>
  <p>Limitations of <code>background-image</code> <code>background-size</code> and <code>background-position</code> in Outlook desktop :</p>
  <ul>
    <li>If <code>background-size</code> is not specified, <code>no-repeat</code> will be ignored in Outlook.</li>
    <li>If the specified <code>background-size</code> is a single attribute in percent, the height will be <code>auto</code> as in standard CSS. In Outlook, the image will never overflow the element, it will shrink instead of being cropped similar to other clients.</li>
  </ul>
</div>

#### Attributes

| attribute             | accepts                 | description                                                                                            | default value |
| --------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------ | ------------- |
| aria-label            | string                  | adds an `aria-label` attribute to the section container                                                |               |
| aria-roledescription  | string                  | adds an `aria-roledescription` attribute to the section container                                      |               |
| background-color      | CSS color formats       | section color                                                                                          |               |
| background-position   | string                  | CSS values, i.e. `left` `center` `right` + `top` `center` `bottom` <br>(see outlook limitations above) | `top center`  |
| background-position-x | string                  | CSS values, i.e. `left` `center` `right` <br>(see outlook limitations below)                           |               |
| background-position-y | string                  | CSS values, i.e. `top` `center` `bottom` <br>(see outlook limitations below)                           |               |
| background-repeat     | `repeat` `no-repeat`    | set the background image to repeat                                                                     |               |
| background-size       | string                  | CSS values e.g. `auto` `cover` `contain` `px` `%` size                                                 | `auto`        |
| background-url        | string                  | background image, in URL format                                                                        |               |
| border                | string                  | CSS border format                                                                                      |               |
| border-bottom         | string                  | CSS border format                                                                                      |               |
| border-left           | string                  | CSS border format                                                                                      |               |
| border-radius         | string                  | border radius                                                                                          |               |
| border-right          | string                  | CSS border format                                                                                      |               |
| border-top            | string                  | CSS border format                                                                                      |               |
| column-align          | `left` `center` `right` | horizontal alignment of columns when they don't span full width                                        |               |
| css-class             | string                  | class name, added to the root HTML element created                                                     |               |
| column-order          | `ltr` `rtl`             | set the display order of direct children                                                               |               |
| direction             | `ltr` `rtl`             | deprecated alias of `column-order` for backwards compatibility                                         |               |
| full-width            | `full-width` `false`    | make the section full-width                                                                            |               |
| gutter                | `px` `%`                | sets an equal spacing between each column                                                              |               |
| padding               | `px` `%`                | section padding, supports up to 4 parameters                                                           | `20px 0`      |
| padding-bottom        | `px` `%`                | section bottom padding                                                                                 |               |
| padding-left          | `px` `%`                | section left padding                                                                                   |               |
| padding-right         | `px` `%`                | section right padding                                                                                  |               |
| padding-top           | `px` `%`                | section top padding                                                                                    |               |
| role                  | string                  | adds a `role` attribute to the section container                                                       |               |
| text-align            | `left` `center` `right` | deprecated alias of `column-align` for backwards compatibility                                         | `center`      |

<p class="cta-container"><a class="cta" href="https://mjml.io/try-it-live/components/section">Try it live</a></p>

<div class="alert alert-note" role="alert">
  <p>Note</p>
  <p>For Outlook classic, the bottom <code>padding</code> is limited to <code>80px</code> when combined with a <code>background-url</code>. This is to prevent content being cut off due to a quirk in how Outlook handles the automatic sizing.</p>
</div>

##### Modifiers

###### Dark-mode

| attribute                 | accepts           | description                                                                       | default value |
| ------------------------- | ----------------- | --------------------------------------------------------------------------------- | ------------- |
| background-color--dark    | CSS color formats | background color to use in dark mode                                              |               |
| background-url--dark      | string            | background image to use in dark mode                                              |               |
| border-color--dark        | CSS color formats | border color to use in dark mode for all sides                                    |               |
| border-bottom-color--dark | CSS color formats | bottom border color in dark mode - overrides `border-color--dark` for bottom only |               |
| border-left-color--dark   | CSS color formats | left border color in dark mode - overrides `border-color--dark` for left only     |               |
| border-right-color--dark  | CSS color formats | right border color in dark mode - overrides `border-color--dark` for right only   |               |
| border-top-color--dark    | CSS color formats | top border color in dark mode - overrides `border-color--dark` for top only       |               |

<div class="alert alert-note" role="alert">
  <p>Note</p>
  <p>All <code>--dark</code> modifier attributes require <code>support-dark-mode="true"</code> to be set on the <code>&lt;mjml&gt;</code> tag to work effectively in all supported clients.</p>
</div>

###### Responsive

| attribute                         | accepts                 | description                                                         | default value |
| --------------------------------- | ----------------------- | ------------------------------------------------------------------- | ------------- |
| background-position--responsive   | string                  | CSS values, i.e. `left` `center` `right` + `top` `center` `bottom`  |               |
| background-position-x--responsive | string                  | CSS values, i.e. `left` `center` `right`                            |               |
| background-position-y--responsive | string                  | CSS values, i.e. `top` `center` `bottom`                            |               |
| background-repeat--responsive     | `repeat` `no-repeat`    | set the background image to repeat                                  |               |
| background-size--responsive       | string                  | CSS values e.g. `auto` `cover` `contain` `px` `%` size              |               |
| column-align--responsive          | `left` `center` `right` | horizontal alignment of columns when they don't span full width     |               |
| gutter--responsive                | `px` `%`                | sets an equal spacing between each column                           |               |
| padding--responsive               | `px` `%`                | section padding, supports up to 4 parameters                        |               |
| padding-bottom--responsive        | `px` `%`                | section bottom padding                                              |               |
| padding-left--responsive          | `px` `%`                | section left padding                                                |               |
| padding-right--responsive         | `px` `%`                | section right padding                                               |               |
| padding-top--responsive           | `px` `%`                | section top padding                                                 |               |

#### mj-section-header and mj-section-footer

These tags share the following attributes:

##### Attributes

| attribute        | accepts           | description                                                                                                              | default value                               |
| ---------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| background-color | CSS color formats | background color                                                                                                         |                                             |
| border           | string            | CSS border format                                                                                                        |                                             |
| border-bottom    | string            | CSS bottom border format                                                                                                 |                                             |
| border-left      | string            | CSS left border format                                                                                                   |                                             |
| border-radius    | string            | border radius                                                                                                            |                                             |
| border-right     | string            | CSS right border format                                                                                                  |                                             |
| border-top       | string            | CSS top border format                                                                                                    |                                             |
| css-class        | string            | class name added to the slot table                                                                                       |                                             |
| direction        | `ltr` `rtl`       | text direction for slot content; inherits the resolved content direction when unset, and child direction can override it | resolved content direction (`ltr` if unset) |
| gap              | `px`              | spacing between the slot and the columns                                                                                 |                                             |
| padding          | `px` `%`          | slot padding, supports up to 4 parameters                                                                                |                                             |
| padding-bottom   | `px` `%`          | slot bottom padding                                                                                                      |                                             |
| padding-left     | `px` `%`          | slot left padding                                                                                                        |                                             |
| padding-right    | `px` `%`          | slot right padding                                                                                                       |                                             |
| padding-top      | `px` `%`          | slot top padding                                                                                                         |                                             |

##### Modifiers

###### Dark-mode

| attribute                 | accepts           | description                              | default value |
| ------------------------- | ----------------- | ---------------------------------------- | ------------- |
| background-color--dark    | CSS color formats | background color in dark mode            |               |
| border-color--dark        | CSS color formats | border color in dark mode for all sides  |               |
| border-bottom-color--dark | CSS color formats | bottom border color in dark mode         |               |
| border-left-color--dark   | CSS color formats | left border color in dark mode           |               |
| border-right-color--dark  | CSS color formats | right border color in dark mode          |               |
| border-top-color--dark    | CSS color formats | top border color in dark mode            |               |

<div class="alert alert-note" role="alert">
  <p>Note</p>
  <p>All <code>--dark</code> modifier attributes require <code>support-dark-mode="true"</code> to be set on the <code>&lt;mjml&gt;</code> tag to work effectively in all supported clients.</p>
</div>

###### Responsive

| attribute                  | accepts  | description                                 | default value |
| -------------------------- | -------- | ------------------------------------------- | ------------- |
| gap--responsive            | `px`     | responsive spacing between slot and columns |               |
| padding--responsive        | `px` `%` | slot padding, supports up to 4 parameters   |               |
| padding-bottom--responsive | `px` `%` | slot bottom padding                         |               |
| padding-left--responsive   | `px` `%` | slot left padding                           |               |
| padding-right--responsive  | `px` `%` | slot right padding                          |               |
| padding-top--responsive    | `px` `%` | slot top padding                            |               |
