import {automation} from './assistance.mjs'

// Retrieval only. A relevant passage does not determine its polarity,
// audience, exceptions or applicability. Keep these out of rule evidence.
const normative=/\b(?:must|shall|should|only|please|expected|required?|requires|mandatory|forbid\w*|reject\w*|prohibit\w*|allowed|welcome|cannot|not|don't|avoid|prefer\w*|before|after|until|unless|responsib\w*|recommend\w*|encourag\w*)\b/
const toolActions={
  coding:/\b(?:coding|code|patches|implementation|programming|contributors?|contributions?|pull requests?)\b/,
  posting:/\b(?:submit\w*|post\w*|open|publish|interact\w*|autonomous|on behalf)\b/,
  prose:/\b(?:comments?|discussions?|communicat\w*|respond|replies|messages?)\b/,
  description:/\b(?:prs?|pull requests?)\b.{0,60}\b(?:description|body|own words|explain)\b/,
  review:/\b(?:understand\w*|understood|human in the loop|personally review|double-check|verify|proofread)\b/,
  disclosure:/\b(?:disclos\w*|declar\w*|attribut\w*|acknowledg\w*|credit|trailer|co-authored-by)\b/
}
const process={
  assignment:/\bassign\w*\b.{0,70}\b(?:working|start|begin|coding)\b|\b(?:work|start|begin|issue|coding)\b.{0,70}\bassign\w*\b/,
  claim:/\b(?:claim\w* (?:an? |the |this )?(?:task|issue)|let us know|working on it)\b/,
  discussion:/\b(?:discuss(?:ing|ion)?|consult|proposal|(?:open|create|file|raise) (?:a new|an) issue)\b/,
  access:/\b(?:accept\w*|welcome|appreciated|invited|external|outside|non-maintainers)\b.{0,80}\b(?:patches|contribut\w*|prs?|pull requests?)\b|\b(?:contributions?|contributors?|pull requests?) (?:are|is) \w* ?(?:welcome|accepted|appreciated)\b/,
  tests:/\btests?\b/
}

export function* leads({text,heading},file) {
  const directive=normative.test(text)
  if (/\b(?:patent|warranties|warrant that|represent and warrant|indemnif\w*)\b/.test(text)) return
  const ai=automation.test(text) || automation.test(heading)
  if (ai && directive && !/\b(?:as an example|for instance|example output)\b/.test(text)) {
    for (const [key,pattern] of Object.entries(toolActions)) {
      if (!pattern.test(text)) continue
      if (key==='posting' && !/\b(?:agents?|bots?|automatic\w*|autonomous|on behalf)\b/.test(text)) continue
      if (key==='posting' && /agent-generated|sign-off|trailer/.test(text)) continue
      if (['prose','description'].includes(key) && !/\b(?:writ\w*|draft\w*|generat\w*|own words|human|authored|translat\w*)\b/.test(text)) continue
      if (key==='description' && /disclose|declare/.test(text)) continue
      if (key==='coding' && /code review|pr descriptions?|pull request (?:body|description)|posts? comments?/.test(text)) continue
      yield [key,automation.test(text)?3:2]
    }
  }
  if (file.type==='readme' && !/contribut|pull request/.test(heading+' '+text)) return
  if (!directive && !/^(?:check|test|discuss|open|have|ensure|if |make sure)|appreciated|welcome/.test(text)) return
  for (const [key,pattern] of Object.entries(process)) {
    if (!pattern.test(text)) continue
    if (key==='discussion' && !/before|first|prior|proposal|feature|plan|approach|start|implement|if (?:no|none|an? relevant)/.test(text)) continue
    if (key==='assignment' && (!/work|start|begin|coding/.test(text) || /reviewer|assign a review|someone else|check if|check whether|before (?:sending|opening|submitting)/.test(text))) continue
    if (key==='claim' && !/\b(?:issues?|tasks?)\b/.test(text+' '+heading)) continue
    if (key==='tests' && !/pass|succeed|add|write|update|run|have|cover|include|check/.test(text)) continue
    if (key==='access' && ai) continue
    yield [key,directive?2:1]
  }
}
