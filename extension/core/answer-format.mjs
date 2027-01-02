// Advertise the same constraints the local verifier enforces. Schema
// descriptions guide generation. They do not bypass local validation.
export const policyUnits=600
export const issueUnits=900
const citations='Use distinct supplied paragraph IDs. Never cite opening or closing fence markers. A command body must be cited together with the paragraph introducing its example.'
export const policyFormat='Single line per rule, when and exception text, each at most '+policyUnits+
  ' UTF-16 units. Keep essential conditions in when and carve-outs in exceptions. '+citations
export const issueFormat='Single line per detail, at most '+issueUnits+' UTF-16 units. '+citations
