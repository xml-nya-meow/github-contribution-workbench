// Advertise the same constraints the local verifier enforces. Schema
// descriptions guide generation. They do not bypass local validation.
export const policyUnits=600
export const issueUnits=900
const citations='Use distinct supplied paragraph IDs. Never cite opening or closing fence markers. A command body must be cited together with the paragraph introducing its example.'
const scope='Name the intended actor. Separate rules for human contributors from instructions to agents. Keep requests distinct from mandates. Limit each exception to its stated action and audience.'
export const policyFormat='Single line per rule, when and exception text, each at most '+policyUnits+
  ' UTF-16 units. Keep essential conditions in when and carve-outs in exceptions. '+citations+' '+scope+
  ' Before allow, check all relevant actions. If an applicable disclosure, review, consultation or other prerequisite limits this permission, use conditional and cite the linked duty in this row too.'
export const issueFormat='Single line per detail, at most '+issueUnits+' UTF-16 units. '+citations+' '+scope+
  ' Check triggers against this issue alone. If the rule depends on the patch type and that type is unsettled, use depends and name the missing fact.'
