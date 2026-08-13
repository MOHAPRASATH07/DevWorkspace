/**
 * deepDiff(a, b)
 * Returns { added, removed, changed } where each is a flat object
 * keyed by dot-notation path, e.g. "user.address.city"
 *
 * added:   keys present in b but not a
 * removed: keys present in a but not b
 * changed: keys present in both but with different primitive values
 */
export function deepDiff(a, b, prefix = '') {
  const added   = {}
  const removed = {}
  const changed = {}

  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
  const isArr = v => Array.isArray(v)

  const aKeys = a && typeof a === 'object' ? Object.keys(a) : []
  const bKeys = b && typeof b === 'object' ? Object.keys(b) : []
  const allKeys = new Set([...aKeys, ...bKeys])

  for (const key of allKeys) {
    const path  = prefix ? `${prefix}.${key}` : key
    const aVal  = a?.[key]
    const bVal  = b?.[key]

    const aHas  = aKeys.includes(key)
    const bHas  = bKeys.includes(key)

    if (!aHas) {
      added[path] = bVal
    } else if (!bHas) {
      removed[path] = aVal
    } else if (isObj(aVal) && isObj(bVal)) {
      // Recurse into nested objects
      const nested = deepDiff(aVal, bVal, path)
      Object.assign(added,   nested.added)
      Object.assign(removed, nested.removed)
      Object.assign(changed, nested.changed)
    } else if (isArr(aVal) && isArr(bVal)) {
      // Compare arrays element by element
      const len = Math.max(aVal.length, bVal.length)
      for (let i = 0; i < len; i++) {
        const iPath = `${path}[${i}]`
        if (i >= aVal.length) {
          added[iPath] = bVal[i]
        } else if (i >= bVal.length) {
          removed[iPath] = aVal[i]
        } else if (JSON.stringify(aVal[i]) !== JSON.stringify(bVal[i])) {
          if (isObj(aVal[i]) && isObj(bVal[i])) {
            const nested = deepDiff(aVal[i], bVal[i], iPath)
            Object.assign(added,   nested.added)
            Object.assign(removed, nested.removed)
            Object.assign(changed, nested.changed)
          } else {
            changed[iPath] = { from: aVal[i], to: bVal[i] }
          }
        }
      }
    } else if (JSON.stringify(aVal) !== JSON.stringify(bVal)) {
      changed[path] = { from: aVal, to: bVal }
    }
  }

  return { added, removed, changed }
}
