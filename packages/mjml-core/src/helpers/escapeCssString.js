export default function escapeCssString(value) {
  return JSON.stringify(String(value))
    .replace(/<\//gi, '<\\/')
    .replace(/\\r/g, '\\a ')
    .replace(/\\n/g, '\\a ')
    .replace(/\\t/g, '\\9 ')
}
