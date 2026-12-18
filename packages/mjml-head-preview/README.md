### mj-preview

This tag allows you to set the preview text that will be displayed in the inbox of the recipient.

```xml
<mjml>
 <mj-head>
   <mj-preview>Hello MJML</mj-preview>
 </mj-head>
 <mj-body>
   <mj-section>
     <mj-column>
       <mj-text>
         Hello World!
       </mj-text>
     </mj-column>
   </mj-section>
 </mj-body>
</mjml>
```

#### Attributes

| attribute            | accepts | description                                                                                                                                                       | default value |
| -------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| fill-space           | integer | Number of spacing units appended after preview text. Values above 200 are capped at 200; negative values produce no filler.                                       | `0`           |
| fill-space-unit      | string  | Unit used for spacing: at most 36 characters, containing only whitespace and semicolon-terminated HTML character references. Invalid values use the default unit. | `&#847;`      |


<p class="cta-container"><a class="cta" href="https://mjml.io/try-it-live/components/head-preview">Try it live</a></p>
