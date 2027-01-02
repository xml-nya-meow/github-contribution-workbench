import {automation} from './assistance.mjs'

// Classify only the named targets of a ban or a list item. Never expand
// "no AI for reviews" into a ban on writing code.
const useHeading=/(?:^|\s)(acceptable|unacceptable|permitted|prohibited|forbidden|allowed|disallowed) (?:ai )?uses?:?$/
const exceptions=/\b(?:if|unless|except|until|without|only|such as|e\.g\.|unreviewed|substantial|large|fully|entirely|trivial)\b/
const comments=/\b(?:comments?|discussions?|responses?|replies|messages?|communication)\b/
const descriptions=/\b(?:prs?|pull requests?) (?:descriptions?|bod(?:y|ies))\b/
const edits=/\b(?:translat\w*|proof[- ]?read\w*|grammar|copy[- ]?editing)\b/
const agent=/\b(?:agents?|bots?|automated tools?)\b/

// Universal quantifiers must apply to the submitted material itself.
// A ban on generated images or on a specific class of patches is narrower.
function* universal(body) {
  const sentences=body.split(/(?<=[.!?])\s+/)
  for (let i=0;i<sentences.length;i++) {
    const s=sentences[i]
    if (exceptions.test(s) || /\b(?:(?:not|don't|never) (?:decline|reject|ban)|no longer|examples?|may|some|most|might|typically|usually)\b/.test(s)) continue
    const reject=/\b(?:decline|reject|ban|do not accept|don't accept) (?:all |any )?(?:contributions?|submissions?) (?:that |which )?(?:contain|include|with) (?:any )?(?:ai|llm)[- ]generated content[.!]?$/.test(s)
    const author=automation.test(body) && /\ball (?:submitted content|submissions?)\b.{0,52}\bmust be (?:entirely )?written\b.{0,42}\bby (?:you|the (?:author|contributor)|a human)\b/.test(s)
    if (!reject && !author) continue
    const note='针对全部提交内容的限制，核对语言辅助等例外。'
    yield ['coding','forbid',undefined,note]
    yield ['description','forbid',undefined,note]
    const scope=sentences[i+1] || ''
    if (/^(?:this|that) includes?\b/.test(scope) && comments.test(scope) && !/\bnot\b/.test(scope)) yield ['prose','forbid',undefined,note]
  }
}

export function* usageLimits({body,heading,lead}) {
  if (automation.test(body) && !/good first issues?/.test(body)) yield* universal(body)
  const title=lead || heading
  const list=useHeading.exec(title)
  const contextual=list && !/\b(?:not|no|never)\b/.test(title) && automation.test(title+' '+heading+' '+body)
  const negative=contextual && /^(?:unacceptable|prohibited|forbidden|disallowed)$/.test(list[1])
  const s=body.split(/(?<=[.!?])\s+/)[0]
  if (contextual && !negative && edits.test(s) && !/\b(?:never|not|avoid)\b/.test(s)) {
    const note='原文列出翻译或校对等有限用途。'
    if (comments.test(s)) yield ['prose','conditional','language',note]
    if (descriptions.test(s)) yield ['description','conditional','language',note]
  }
  if (negative) {
    if (/without\b.{0,110}\b(?:verifying|reviewing|checking)/.test(s) && /output|code|changes/.test(s)) yield ['review','require']
    if (/\b(?:solve|implement|write)\b.{0,66}\b(?:yourself|on your own)\b/.test(s) && /without (?:ai|an? llm)/.test(s)) {
      yield ['coding','conditional',undefined,'禁止用工具替代本人解决问题的能力。','limited-ban']
    }
    if (agent.test(s) && /interacting with|submitting|commenting|posting|opening/.test(s) && !/without|unless/.test(s)) {
      yield ['posting','forbid',undefined,'禁止清单所列的代理对外操作。']
    }
  }
  const shorthand=/^no (?:ai|llms?)(?:\s*(?:\/|or|and)\s*(?:no )?(?:ai|llms?))?(?: tools?)? (?:for|in|on|to)\b/.test(s)
  const absolute=/\b(?:forbids?|prohibits?|bans?) (?:the )?(?:use|usage) of\b/.test(s) && automation.test(s) &&
    /\b(?:any (?:kind of |form of )?contributions?|all contributions?)\b/.test(s) && !/not |don't|never |won't/.test(s)
  if ((!shorthand && !absolute) || exceptions.test(s) || /good first issue/.test(s)) return
  if (absolute || /\b(?:patches|coding|writing code|code(?! reviews?| comments?)|(?:prs?|pull requests?)(?! (?:descriptions?|reviews?|comments?)))\b/.test(s)) {
    yield ['coding','forbid']
  }
  if (comments.test(s)) yield ['prose','forbid']
  if (descriptions.test(s)) yield ['description','forbid']
  if (absolute && agent.test(s)) yield ['posting','forbid']
}
