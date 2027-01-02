// Look for a specific action, timing and strength in the same instruction.
// A suggestion to coordinate is weaker than a prerequisite for submitting.
const soft=/\b(?:recommend(?:ed)?|encourag(?:e|ed)|should|helpful|good idea|suggest|ideally|prefer(?:red)?|when in doubt)\b/
const advice=/\b(?:safest|safer|advisable|wise|preferable|best) (?:is |would be )?to\b/
const first=/\b(?:first|before|prior to|in advance|up ?front|ahead of|early on|always need)\b/
const talk=/\b(?:discuss(?:ion|ed|ing)?|consult|ask before (?:start|work|committ|cod|implement)\w*|check(?:ing)? (?:in )?with|talk (?:to|with|first)|(?:open|file|create) (?:an|a new) issue|propose (?:the )?changes)\b/
const noIssue=/\bif (?:there (?:is no|isn't an?)|no) (?:existing )?issue\b/
const significant=/\b(?:major|substantial|significant|large|breaking|non-trivial) (?:new )?(?:features?|changes?|refactors?|redesigns?)\b/
const largerThanFix=/\b(?:larger|bigger|more|greater) than (?:a |a small )?(?:bug ?fix|typo|documentation change)\b/
const proposal=/\b(?:raise|open|file|create|start(?:ing)? with) (?:an? |a new )?(?:issue|feature request|proposal|rfc)\b/
const pr=/\b(?:pr|pull request)s?\b/
const mandate=/\b(?:must|mandatory|required|needs? to|have to|ensure|make sure|please)\b/
const invitation=/\b(?:welcomes?|appreciate|accept(?:ing)?)\s+(?:(?:all|any|outside|external|your|new|community|code|and|welcome)\W+){0,4}contributions?\b|\b(?:contributions?|pull requests?) (?:are |is )?(?:always )?welcome\b|\bwelcome to contribute\b|\b(?:feel free to (?:open|submit)|submit patches as)(?: github)? pull requests?\b/
const restricted=/\b(?:only accept|not accept|don't accept|cannot accept|not welcome|not accepting|not currently accepting|no longer accept)\b/
const eligibility=[
  /\b(?:must|need to) be (?:vouched|sponsored|invited)\b/,
  /\b(?:outside|external|new|first-time) (?:contributors|authors|the maintainer team).{0,60}(?:invited|approved|vouch|sponsor|allowlist|whitelist|stays? open (?:only )?(?:if|when))/,
  /\bonly accepts? (?:code )?(?:contributions|patches|pull requests) from (?:people|those|members|approved|invited)/,
  /\b(?:use|have|require) (?:a )?vouch(?:ing)? system for\b/
]
const tests=/\b(?:unit |regression |integration |automated |new |existing )?tests?\b/
const testVerb=/\b(?:add|write|run|include|create|provide|execute|update|cover|pass|have|accompanied by|accompany|require)\b.{0,48}\btests?\b|\btests? (?:must |should )?(?:be (?:provided|included|added|written)|pass|are required)\b|\btest (?:it|the changes?|your (?:code|changes?|work))\b/
const beforeWork=/\b(?:before (?:you )?(?:start|begin|work|cod|writ|implement|mak(?:e|ing) (?:any )?(?:code )?changes)|prior to (?:start|work)|beforehand)/
const invitationToPeople=/\b(?:we welcome (?:new |all )?contributors|(?:prs|pull requests) are (?:very |always )?encouraged)\b/
const trigger=/\b(?:for (?:any |all )?(?:new features?|bug ?fixes)|(?:that|which) (?:change behavior|fix bugs?|introduce[s]? something new))\b/
const waitsForOwner=[
  /\bonly (?:begin|start|work)\b.{0,80}\b(?:when|once|after)\b.{0,60}\bassigned to you\b/,
  /\b(?:cannot|can't|do not|don't) (?:begin|start|work)\b.{0,80}\buntil\b.{0,60}\bassigned to you\b/,
  /\b(?:after|once) (?:the |this |your )?(?:issue|task|ticket) (?:is|has been) assigned to you,? you (?:can|may|should) (?:begin|start|work)\b/
]

export function* workflow({text,heading,prior,checklist}) {
  for (const s of text.split(/(?<=[.!?])\s+/)) {
    if (/^(?:(?:we (?:do not|don't)|(?:this (?:project|repository)|the [\w -]+ project) does not) accept|we are (?:currently )?not accepting) (?:external |outside )?(?:contributions|pull requests)[.!]?$|^this is a read-only (?:repository|tracker)[.!]?$|^不接受外部贡献。?$/.test(s)) {
      yield ['access','forbid']
    } else if (/\b(?:do not|don't|does not) accept (?:pull requests|code contributions|patches) from (?:non[- ]maintainers|outsiders|external contributors)(?:[.!]?$| and do not allow code change proposals)/.test(s)) {
      yield ['access','forbid',undefined,'限制外部代码提交，其他参与方式请另查。']
    } else if (eligibility.some(pattern=>pattern.test(s)) && !/not (?:use|require)|no longer|not need/.test(s)) {
      yield ['access','conditional',undefined,'外部贡献者可能需要先满足资格条件。']
    } else if ((invitation.test(s.replace(/\(and welcome!\)/g,'')) || invitationToPeople.test(s) || /^(?:all )?(?:contributors|pull requests|contributions) are (?:very |greatly |always )?(?:welcome|appreciated)[.!]?$|we value contributions from people|(?:fixes|patches).{0,46}are (?:all )?welcome/.test(s)) && !restricted.test(s) && !/only |unless |except |contributions? (?:to|from) (?:our|the) docs|(?:ai|llm)[- ]generated contributions/.test(s)) {
      yield ['access','allow',undefined,'有参与邀请，具体改动仍需核实范围。']
    }
    if (pr.test(s) && /\b(?:must|need to|required to) (?:reference|link to|fix|address|resolve) (?:an? |the )?(?:existing|open|accepted|approved) issue\b/.test(s) && !/not (?:required|need)|do not|don't|except/.test(s)) {
      yield ['issueLink','require',undefined,'请核对 Issue 状态、关联方式和适用对象。']
    }

    if (/\b(?:do not|don't|need not|never|not required to|not necessary to) (?:wait|get assigned|claim|ask to be assigned)\b|\b(?:does|do) not apply\b/.test(s)) continue
    // Checking for an existing owner does not require waiting for assignment.
    const checkOnly=/\b(?:check|see|verify|find out) (?:first )?(?:if|whether)\b.{0,80}\b(?:assigned|claimed)\b|\b(?:assigned to|claimed by) (?:anyone|someone else|another)\b/.test(s)
    const assigned=!checkOnly && /\b(?:claim(?:ed)?|assign(?:ed|ment)?|reserved)\b/.test(s) &&
      !/needs issue assignment|assign.{0,25}(?:reviewer|review team)|\b(?:reviewer|review) (?:is |has been )?assign/.test(s)
    const free=/unassigned issues (?:are )?(?:free|available)|no assignment (?:is )?required|(?:no need to|don't|do not) ask for permission|without (?:being assigned|assignment|permission)/.test(s)
    const byPR=/\b(?:assigned|claimed)["']? (?:by|when|once|upon) (?:you )?(?:open|submit|creat|fil)\w* (?:an? |your )?(?:pr|pull request)\b/.test(s)
    if (/\b(?:not|never) (?:assigned|claimed) by\b/.test(s)) continue
    if (byPR && !/\b(?:not|only if|unless|except)\b/.test(s)) {
      yield ['assignment','free']
      yield ['claim','free',undefined,'提交 PR 本身可表示认领，核对后续通知要求。']
    } else if (/\b(?:does not|we do not|we don't) assign issues\b/.test(s) && !/unless|except|until|before|automatically| to /.test(s)) {
      yield ['assignment','free']
    } else if (free && !/unless|except/.test(s)) {
      yield ['assignment','free']
      if (pr.test(text) && /no need to.{0,90}(?:comment|claim)/.test(text)) yield ['claim','free']
    } else if (assigned || /动工前.{0,6}(?:获|被)分配/.test(s)) {
      if (waitsForOwner.some(pattern=>pattern.test(s)) && !/\b(?:unless|except|not only|not assigned)\b/.test(s)) {
        yield ['assignment','require',undefined,'指南把获分配和开始工作相联系，请核对次序。']
      }
      if ((beforeWork.test(s) && /(?:wait|must|need|please|get|be) .{0,60}assign|assign.{0,20}first/.test(s)) || /动工前.{0,6}(?:获|被)分配/.test(s)) yield ['assignment','require']
      const alternative=/\bor\b.{0,80}help wanted|first[- ]time|new contributors?/.test(s)
      const explicit=/\b(?:please|must|need to) claim (?:the |this |an )?issue\b/.test(s)
      if (explicit || (pr.test(s) && /before|must|require|need|assigned to you/.test(s) && /claim|issue|assigned to you/.test(s)) || (alternative && /assigned.{0,25}to you/.test(s))) {
        yield ['claim',alternative?'conditional':'require',undefined,alternative?'认领条件包含适用对象或标签例外。':undefined]
      }
    }
    if (/working on an issue|work on (?:an?|this) issue/.test(s) && soft.test(s) && /let .*know|comment|leave a note/.test(s)) yield ['claim','caution']

    const exemption=/\b(?:without|no need|no prior|do not need|don't need|not necessary|not required|optional|need not)\b/.test(s)
    const missingIssue=noIssue.test(s) || /\bif none exists?\b/.test(s) && /issue/.test(s)
    if (!exemption && missingIssue && /\b(?:open|create|file|start) (?:one|an? (?:new )?(?:issue|discussion))\b/.test(s) && !/don't|do not/.test(s)) {
      yield ['discussion','conditional',undefined,'未有对应 Issue 时，先核对提议流程。']
      if (/working on it|intent to work|you will work/.test(s)) yield ['claim','conditional',undefined,'新开 Issue 时可能需要说明你的工作意向。']
    } else if (/if (?:an? )?(?:relevant )?issue (?:already )?exists\b.{0,50}\bdiscuss\b/.test(s) && !/do not|don't/.test(s)) {
      yield ['discussion','conditional',undefined,'已有 Issue 时，核对讨论流程。']
    } else if (significant.test(s) && /(?:do not|don't) start (?:coding|implementing|work)/.test(s) && /issue|discussion|mailing list/.test(text)) {
      yield ['discussion','conditional',undefined,'重大改动开始前有提议流程，请查原文。']
    } else if (exemption && /without prior discussion/.test(s) && /fix|bug/.test(s)) {
      yield ['discussion','conditional',undefined,'部分修复可免预先讨论，请核实例外。']
    } else if (!exemption && !/\b(?:do not|never|don't) (?:open|discuss|talk|file|raise|create|start)|needs discussion|draft (?:pr|pull request)|if you want to discuss|before (?:you )?(?:raise|create|open|file) (?:an?|the) (?:new )?issue/.test(s) &&
      ((talk.test(s) && (first.test(s) || /strongly recommend|highly recommend|must discuss/.test(s))) ||
        (proposal.test(s) && first.test(s)) || /先讨论再/.test(s))) {
      const narrow=(/\b(?:when|if)\b/.test(s) && significant.test(s)) || largerThanFix.test(s) || /\bdiscuss (?:new )?features\b/.test(s)
      const suggested=(soft.test(s) || advice.test(s)) && !/\b(?:must|required|mandatory)\b/.test(s)
      yield ['discussion',suggested?'caution':narrow?'conditional':'require',undefined,
        narrow?'功能或重大改动有事先沟通流程，核对适用范围。':'先核对哪些改动需要沟通，以及沟通时点。']
    }

    if (exemption || /\b(?:must not|do not|don't|never|no|avoid) (?:add|run|write|include|require|tests?)\b|\bnot (?:required|needed|necessary|mandatory)\b/.test(s)) continue
    const imperative=/^(?:please )?(?:add|write|run|include|create|provide|execute|update|test|cover|pass|check|verify|ensure|have test cases)\b/
    const manual=/\b(?:manually )?test (?:your |the )?(?:work|changes|code|patch) before\b/.test(s) && pr.test(s)
    const check=checklist && /(?:^|[- :])tests? (?:must )?pass\b/.test(s)
    const scoped=testVerb.test(s) && trigger.test(s) && (soft.test(s) || mandate.test(s) || imperative.test(s))
    if (/\b(?:changes|contributions|patches) with test (?:cases|coverage)\b.{0,36}\b(?:easier|preferred|encouraged)\b/.test(s)) {
      yield ['tests','caution']
    } else if (scoped) {
      yield ['tests','conditional',undefined,soft.test(s)?'部分变更建议补测，核对适用类型。':'指定变更有测试要求，核对适用类型。']
    } else if ((manual && !/\b(?:cannot|unable to|failed to|not|don't|never|how to|avoid|did you)\b/.test(s)) || check ||
        /^(?:make|submit)\b.{0,65}\bwith (?:new |updated )?passing tests\b/.test(s) ||
        (mandate.test(s) && /tests? succeed\b/.test(s)) ||
        (tests.test(s) && testVerb.test(s) && (mandate.test(s) || soft.test(s) ||
        (imperative.test(s) && (!/^(?:run|execute)\b/.test(s) || first.test(s) || /before|checklist/.test(heading))) ||
        /before you (?:push|submit)|successfully passes the ci tests/.test(s))) ||
        /必须.{0,10}测试|must pass (?:all )?ci (?:checks|tests)|successfully passes the ci tests|must come with a reproducer|should (?:also )?test the\b/.test(s) ||
        (/\bensure\b.+:$/.test(prior) && /^(?:unit|integration) tested\b/.test(s))) {
      yield ['tests',!/\bmust\b/.test(s) && soft.test(s) && !/please (?:add|run)|ensure/.test(s)?'caution':'require']
    }
  }
}
