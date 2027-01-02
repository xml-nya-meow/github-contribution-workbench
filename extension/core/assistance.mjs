// Classify the operation and the actor separately. A ban on submitting a
// response says nothing about using a tool to edit a draft or run local tests.
export const automation=/\b(?:ai|llms?|agents?|agentic|generative|automated tools?|artificial intelligence|language models?|copilot)\b/
const conversation=/\b(?:comments?|replies|responses?|discussions?|communication|communications|interactions?|communicat(?:e|ing)|speak|messages?|review feedback|public text)\b/
const description=/\b(?:pr|pull[- ]request|pr\/issue|issue\/pr)s? (?:descriptions?|bod(?:y|ies))\b/
const humanOnly=/\b(?:(?:must|need to|have to|shall|should) (?:always )?be (?:fully |entirely )?(?:human[- ](?:written|authored)|written by (?:a )?humans?)|(?:written |write .{0,95})by hand|write .{0,180}yourself|must speak for yourself)\b/
const ban=/\b(?:must not|may not|cannot|can['’]t|do not|don't|never|banned|forbidden|prohibited|not (?:allowed|permitted|acceptable)|disallowed|not accepted)\b/
const post=/\b(?:post|post[s]?ing|file|filing|submi(?:t|tting)|publish|push|open|reply|interact|take action|send|perform)\b/
const soft=/\b(?:discouraged|should (?:avoid|not)|recommend|prefer|avoid using|strongly advise)\b/
const drafted=/\b(?:generat\w*|writ\w*|draft\w*|authored|speak)\b/
const languageHelp=/\b(?:translation[s]?|translating|grammar|proofreading|copy editing|language editing)\b/
const relief=/\b(?:allow(?:ed)?|permit(?:ted)?|fine|acceptable|except(?:ion)?|may use|not considered|does not include|still ok)\b/
const excluded=/\b(?:not (?:required|obliged|necessary|mandatory|forbidden|prohibited|banned)|do not (?:ban|forbid|prohibit)|no (?:need|requirement) to)\b/
const ownReview=/\b(?:review(?:ed|ing)?|read (?:through |the )?(?:your |the )?(?:output|diff|changes)|proofread|double[- ]check|inspect|verify)\b/
const reviewAction=/\b(?:you (?:must|should|need to|review)|must (?:be |have |fully |read and )?review|review\b.{0,65}\b(?:before|what|all|generated|output|your)|human.{0,45}reviews?|(?:reviewed|edited).{0,36}by a human|responsib\w* for review|we expect|must invest|human in the loop)\b/

// Imperatives in an agent guide address the tool. This is evidence about
// the scope of an action, never an instruction to execute it.
function* agentRules(s) {
  for (const part of s.split(/(?<=[.!?])\s+/)) {
    const request=/\b(?:unless|until|without|only (?:when|if))\b.{0,55}\b(?:instruct\w*|ask\w*|approval|permission|consent|authorization|request\w*)\b/.test(part)
    const external=/^(?:please )?(?:do not|don't|never|must not) (?:create|open|submit|post|publish|file|send|push)\b.{0,95}\b(?:issues?|prs?|pull requests?|comments?|reviews?|messages?|commits?|to (?:github|origin))\b/.test(part)
    if (external && !/example|test (?:issue|pr)|duplicate|draft|empty|unrelated|without (?:tests?|a description)/.test(part)) {
      const limited=request || /\b(?:unless|if|until|without)\b/.test(part)
      yield ['posting',limited?'conditional':'forbid','agent',request?'代理对外操作受明确授权条件限制。':'代理指南限制部分对外操作，请核对动作范围。']
    }
    if (/\b(?:always|must) (?:add|include)\b.{0,60}(?:co-authorship|co-authored-by|attribution|assisted-by)/.test(part) && /tool|agent|ai\b|yourself/.test(part)) {
      yield ['disclosure','require','agent','代理生成提交时有署名或尾注要求。']
    }
  }
}

export function* authorship({text:s,prior,heading,neighbors=[]},type) {
  const addressed=type==='agents' || /\b(?:instructions?|guidelines?|notes?|rules) for (?:ai |coding )?agents\b/.test(heading+' '+prior)
  if (addressed) {
    yield* agentRules(s)
    if (/^do not interact with (?:the |this )?(?:project|repository)\b/.test(s)) yield ['posting','forbid','agent','代理与仓库交互受到限制。']
  }
  const sentences=s.split(/(?<=[.!?])\s+/)
  if (sentences.some(part=>/\b(?:autonomous |ai |coding )agents (?:are (?:not allowed|prohibited|banned)|may not|must not) (?:to )?(?:be used for )?(?:contribut\w*|submi\w*|post\w*|open\w*)/.test(part) &&
      !/\b(?:unless|without|until|if)\b/.test(part))) yield ['posting','forbid','agent','核对自主代理参与和提交限制。']
  const here=automation.test(s)
  const context=here || automation.test(heading)
  const inAI=context || automation.test(prior)
  if (inAI && !excluded.test(s) && !/do not disclose|must not disclose|disclosure is optional|need not disclose|does not need disclosure/.test(s)) {
    const direct=/\b(?:must|please|required to|always|need to|should|shall) (?:explicitly |clearly )?(?:disclose|declare|acknowledge|indicate|specify|mention)\b/.test(s)
    const written=/\b(?:must|shall|should|needs? to) be (?:clearly )?(?:disclosed|declared|acknowledged)|\bdisclosure (?:is )?(?:required|mandatory)\b|\brequires? disclosure of\b/.test(s)
    const imperative=/(?:^|: )(?:disclose|declare|acknowledge) (?:it\b|(?:any |all |significant |your |the )*(?:ai|llm|use of|usage of))/.test(s)
    const label=/\b(?:add|apply|use|include)\b.{0,55}\bai[- ](?:generated|assisted|used|use)\b.{0,24}\b(?:label|trailer|tag|line)\b/.test(s)
    const form=here && /\b(?:describe|list|specify|state|identify) (?:which |the |any |all |your )*(?:ai |llm )?(?:models?|tools?)\b/.test(s) && /\b(?:used|usage|generated|assisted)\b/.test(s) && !/\b(?:don't|do not|never|optional)\b/.test(s)
    const attribution=/(?:^|, )disclose (?:it|this|use|the use)\b.*(?:trailer|commit)|\bfill (?:out|in)\b.*\bai disclosure\b/.test(s)
    const coordinated=sentences.some(part=>/\bmust be\b.{0,66}\band (?:clearly )?disclosed\b/.test(part) && !/\bnot\b/.test(part))
    if (written || imperative || label || form || attribution || coordinated || direct && (here || /tool|usage|assistance|use of/.test(s))) {
      const recommended=/\b(?:should disclose|recommend disclosing|encourage disclosure)\b/.test(s) && !s.includes('must')
      yield ['disclosure',recommended?'caution':'require',undefined,
        label?'核对指定的标签、提交标记或尾注。':/significant|substantial|non-trivial|substantive/.test(s)?'披露要求有使用程度或改动范围的条件。':undefined]
    } else if (/\bif\b.{0,90}\bshare\b.+\bdisclose\b.+\bai[- ]generated/.test(s)) {
      yield ['disclosure','conditional',undefined,'分享生成内容时有披露条件。']
    }
  }
  if (/必须披露.{0,5}ai/.test(s)) yield ['disclosure','require']
  const gate=/\b(?:before|prior to) merg(?:e|ing)\b/.test(s) ||
    /^(?:for )?(?:maintainers?|reviewers?)(?: only| requirements?)?$/.test(heading)
  const reviewService=/^(?:code )?review:|(?:during|for|perform|with) (?:a |the )?(?:code|pr|pull request) review\b/.test(s)
  const checksOutput=/\b(?:review|inspect|verify)\b.{0,60}\b(?:output|(?:ai|llm)[- ](?:generated|assisted)|generated (?:code|changes))\b/.test(s)
  const personalReview=/\bmust be reviewed\b.{0,35}\bby (?:you|(?:the |a )?human)|\bpersonally reviewed\b.{0,65}\bbefore (?:you )?(?:submit|open)/.test(s)
  const accountable=/\ba human (?:must|needs to) (?:stay|remain|be) in the loop\b/.test(s)
  if ((inAI || neighbors.some(line=>automation.test(line) && /use|allowed|permitted/.test(line))) &&
      accountable && !gate) yield ['review','require',undefined,'必须由人持续把关，核对原文中的责任范围。']
  const joint=/\b(?:must|need to|have to) (?:review and understand|understand and review)\b.{0,65}\b(?:code|output|changes|work)\b/.test(s)
  const adjacentCode=neighbors.some(line=>automation.test(line) && /\b(?:code|coding|programming|patches)\b/.test(line))
  const contributor=joint || /\byou (?:must|need to|have to) review\b.{0,65}\b(?:code|output|changes|work)\b/.test(s)
  if ((inAI || contributor && adjacentCode) && !gate && (!reviewService || contributor || checksOutput && /\b(?:must|need to|required)\b/.test(s)) &&
      ownReview.test(s) && !excluded.test(s) && !/^\[[ x]\]|(?:tool|agent) review your|automated review tools/.test(s) &&
      !/\bmaintainers? (?:should|must|are)|\breviewers? (?:should|must)|\bnot review\b|\bdo not review\b/.test(s) &&
      (joint || personalReview || reviewAction.test(s) || /^(?:review|read through)\b|fully reviewed and understood|human.{0,60}read the output|review and edit|review all changes/.test(s))) {
    yield ['review','require',undefined,joint?'提交者必须亲自审查并理解改动。':'核对贡献者本人需要检查的内容。',joint?'personal-review':undefined]
  }
  if (/必须人工审查/.test(s)) yield ['review','require']

  // Submission, speaking, and drafting are three different events.
  const requireHuman=/\b(?:must be (?:submitted|created|opened|posted).{0,55}by (?:a )?human|(?:open|submit) (?:the |your )?(?:pr|pull request) yourself|only humans? (?:can|may) (?:post|submit)|automated submissions?\b.{0,150}not appropriate)\b/.test(s)
  const agentAct=/\b(?:ai |automated |coding )?(?:agents?|bots?)\b/.test(s) && post.test(s)
  if (requireHuman || /禁止代理.{0,10}(推送|发布)/.test(s) || /\b(?:don't|do not|cannot) accept (?:contributions|pull requests) from (?:autonomous |ai )?agents\b(?! (?:without|unless|if))/.test(s)) yield ['posting','forbid']
  else if (agentAct && !excluded.test(s) && (ban.test(s) || /\bbans agents|turn it off|no (?:ai )?agents?\b/.test(s))) {
    const consent=/without (?:prior )?(?:explicit |human )?(?:approval|permission|consent)|\b(?:unless|until)\b/.test(s)
    yield ['posting',consent?'conditional':'forbid',undefined,consent?'对外操作需要人工同意。':'核对代理可执行的操作范围。']
  } else if (/never perform.{0,120}on behalf|do not (?:submit|post|open).{0,65}on (?:the |your )?user/.test(s)) yield ['posting','forbid']

  const original=/\b(?:human[- ]written|written by (?:a )?humans?)\b/.test(s)
  if ((inAI || original && /machine translation/.test(s)) && languageHelp.test(s) && relief.test(s) && !/not (?:allowed|permitted|acceptable)|do not (?:translate|use)|must not/.test(s)) {
    yield ['prose','conditional','language',original?'限人写原文的翻译或校对，请查原文。':'翻译、校对等语言辅助有单独规定，请查原文。']
  }
  const extension=/\b(?:also applies to|also issues|but also|including)\b/.test(s) &&
    automation.test(prior) && /do not accept|prohibited|not allowed/.test(prior)
  const human=humanOnly.test(s) || /\b(?:must|have to) be (?:in )?your own words\b|\b(?:are expected to|must|have to) be written by (?:you,? (?:a )?human|(?:a )?humans?)\b/.test(s)
  const whole=s.split(/(?<=[.!?])\s+/).some(part=>automation.test(part) && ban.test(part) &&
    /\b(?:write|generate|draft)\b.{0,25}\b(?:whole|entire|all of)\b/.test(part))
  const scope='限制整篇代写，其他辅助方式需核对。'
  const denied=here && !excluded.test(s) && ban.test(s) && drafted.test(s)
  const personal=/in your own words|comes from you|speak for yourself|your own understanding/.test(s)
  const conditional=here && /may use|can use|review and edit|must be clearly (?:marked|labelled|labeled)|full human|human in the loop|generated by an agent without/.test(s)
  if (description.test(s)) {
    if (whole) yield ['description','conditional',undefined,scope]
    else if (human || extension) yield ['description','forbid']
    else if (here && soft.test(s) && /assist|generat|writ|draft/.test(s)) yield ['description','caution']
    else if (denied && /(?:use|generat|writ|draft).{0,70}(?:pr|pull request) description/.test(s)) yield ['description','forbid']
    else if (conditional && drafted.test(s) || inAI && personal) yield ['description','conditional']
  } else if (inAI && /(?:pr|pull request).{0,40}its description/.test(s) && personal) yield ['description','conditional']
  if (conversation.test(s)) {
    const banOnDrafting=s.split(/(?<=[.!?])\s+/).some(part=>ban.test(part) && conversation.test(part) &&
      /(?:ai|llms?)[- ](?:written|generated|to speak)|(?:ai|llms?) to (?:write|generate) (?:responses|replies|comments)|use (?:ai|llms?) to (?:write|generate)|speak for you/.test(part))
    if (whole) yield ['prose','conditional',undefined,scope]
    else if (human || extension || denied && !soft.test(s) && banOnDrafting) {
      yield ['prose','forbid']
    } else if ((conditional || inAI && personal || here && /also applies to/.test(s)) && !soft.test(s)) {
      yield ['prose','conditional']
    }
  }
  if (/llm.{0,25}generate .{0,10}explanation.{0,15}not acceptable/.test(s)) yield ['prose','forbid',undefined,'限制生成解释内容，其他辅助请查原文。']
  if (/禁止.{0,9}ai.{0,6}(?:代写|回复)/.test(s)) yield ['prose','forbid']
}
