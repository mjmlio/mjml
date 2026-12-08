import ruleError from './ruleError'

export default function validChildren(
  element,
  { components, dependencies, skipElements },
) {
  const { children, tagName } = element

  const Component = components[tagName]

  if (!Component || !children || !children.length) {
    return null
  }

  const errors = []

  for (const child of children) {
    const childTagName = child.tagName
    const ChildComponent = components[childTagName]
    const parentDependencies = dependencies[tagName] || []

    const childIsValid =
      !ChildComponent ||
      skipElements.includes(childTagName) ||
      parentDependencies.includes(childTagName) ||
      parentDependencies.some(
        (dep) => dep instanceof RegExp && dep.test(childTagName),
      )

    if (childIsValid === false) {
      const allowedDependencies = Object.keys(dependencies).filter(
        (key) =>
          dependencies[key].includes(childTagName) ||
          dependencies[key].some(
            (dep) => dep instanceof RegExp && dep.test(childTagName),
          ),
      )

      errors.push(
        ruleError(
          `${childTagName} cannot be used inside ${tagName}, only inside: ${allowedDependencies.join(
            ', ',
          )}`,
          child,
        ),
      )
    }
  }

  if (tagName === 'mj-section') {
    const isColumn = ({ tagName: childTagName }) =>
      childTagName === 'mj-column' || childTagName === 'mj-group'
    const firstColumnIndex = children.findIndex(isColumn)
    const lastColumnIndex = children.reduce(
      (lastIndex, child, index) => (isColumn(child) ? index : lastIndex),
      -1,
    )
    const footerIndex = children.findIndex(
      ({ tagName: childTagName }) => childTagName === 'mj-section-footer',
    )
    const seenSlots = new Set()

    children.forEach((child, index) => {
      const childTagName = child.tagName

      if (['mj-section-header', 'mj-section-footer'].includes(childTagName)) {
        if (seenSlots.has(childTagName)) {
          errors.push(
            ruleError(
              `Only one ${childTagName} is allowed inside mj-section`,
              child,
            ),
          )
        } else {
          seenSlots.add(childTagName)
        }

        if (childTagName === 'mj-section-header') {
          if (firstColumnIndex !== -1 && index > firstColumnIndex) {
            errors.push(
              ruleError(
                'mj-section-header must be placed before all columns and groups',
                child,
              ),
            )
          } else if (footerIndex !== -1 && index > footerIndex) {
            errors.push(
              ruleError(
                'mj-section-header must be placed before mj-section-footer',
                child,
              ),
            )
          }
        } else if (lastColumnIndex !== -1 && index < lastColumnIndex) {
          errors.push(
            ruleError(
              'mj-section-footer must be placed after all columns and groups',
              child,
            ),
          )
        }
      }
    })
  }

  return errors
}
