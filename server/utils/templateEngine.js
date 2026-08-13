import { v4 as uuidv4 } from 'uuid'

/**
 * Replaces template variables in a JSON string:
 *   {{random.id}}       → UUID v4
 *   {{timestamp}}       → Date.now()
 *   {{query.paramName}} → req.query.paramName (or empty string if missing)
 */
export function replaceTemplateVariables(jsonString, req) {
  if (!jsonString) return jsonString

  return jsonString
    .replace(/{{\s*random\.id\s*}}/g, () => uuidv4())
    .replace(/{{\s*timestamp\s*}}/g, () => String(Date.now()))
    .replace(/{{\s*query\.(\w+)\s*}}/g, (_, param) => {
      const val = req.query?.[param]
      return val !== undefined ? String(val) : ''
    })
}
