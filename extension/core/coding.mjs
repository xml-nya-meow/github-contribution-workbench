import {automation} from './assistance.mjs'

const no=/\b(?:must not|may not|cannot|do not|don't|never|not permitted|forbidden|not allowed|banned|prohibited|unacceptable|not accepted|will not accept)\b/
const permissive=/\b(?:can|may) (?:use|be used)|\b(?:allowed|permitted|permissible|welcome the use|free to use|no problem with|fine to use)\b/
const limit=/\b(?:only (?:if|when|for|be)|subject to|as long as|provided|when|if|under|limited to|human in the loop|with disclosure|must review|responsibly)\b/
const generated=/\b(?:generat\w*|author(?:ed|ing)?|writ(?:ten|e|ing)|created|produced|assisted)\b/
const code=/\b(?:cod(?:e|ing)|programming|implementations?|patch(?:es)?|contributions?|pull requests?|prs?|bugfix(?:es)?)\b/
const completion=/\b(?:auto[- ]?complet(?:e|ion)|code completion|boilerplate|mechanical (?:tasks|changes|edits)|trivial bug(?:fixes|s)|small bugfixes)\b/
const restricted=/\b(?:large|substantial|significant|non-trivial|entire|whole|heavily|fully|novel|autonomous)\b/
const background=/\b(?:research|explor\w*|answer questions|code review|proofreading|translation|copy edit\w*)\b/
const scope=/\b(?:first[- ]time|new (?:contributors?|authors?)|accepted issues?|approved issues?|trivial changes|unless|except|without (?:human|review)|that you do not understand)\b/

const welcome=/\b(?:ai|llm) (?:coding tools|programming assistants) are welcome\b|\busing (?:ai|llms?) to (?:write|generate) code is (?:fine|ok|acceptable)\b/
const qualified=[
  /\b(?:ai|llm)[- ]generated contributions are welcome\b.{0,65}\bmust (?:follow|adhere)/,
  /\b(?:ai|llms?) can assist (?:in|with) (?:generating|writing) code\b.{0,110}\b(?:human|responsibility)/,
  /\bwelcome to use (?:ai|llms?)\b.{0,80}\b(?:write code|implement|work on a fix)\b/
]
const safeguard=/\b(?:must (?:understand|explain|review)|without (?:that|full) understanding|(?:able to|can't) explain|responsib\w* for|human oversight|human(?: must (?:remain|stay|be))? in the loop)\b/
const requiredCheck=/\b(?:a human (?:must|needs to)|(?:you|contributors?) (?:must|need to) (?:personally )?(?:review|understand|verify)|(?:personally )?reviewed (?:and edited )?by you|human oversight is required|must be (?:fully )?reviewed)\b/

// Require an actual rejection, a deliverable and tool authorship in a
// single clause. "We reject incomplete tests for AI software" lacks that link.
function rejectedOutput(sentence) {
  const refusal=/\b(?:do not|don't|does not|cannot|won't|will not|no longer) (?:accept|review|merge)\b/
  const passive=/\b(?:not (?:accepted|allowed|permitted)|will be (?:closed|rejected)|are (?:banned|forbidden|prohibited))\b/
  if ((!refusal.test(sentence) && !passive.test(sentence)) || /[,;] (?:yet|but|however|instead)\b/.test(sentence)) return
  if (/\b(?:not forbidden|not prohibited|not banned|not (?:normally|always)|unrelated|example|not limited to|docs? only|copyright|license|disclosure|attribution|signed|not generated)\b/.test(sentence)) return
  const deliverable=/\b(?:code|contributions?|patches|prs?|pull requests?)\b(?! (?:reviews?|comments?|descriptions?|titles?|summaries))/
  const viaTool=/\b(?:generated|assisted|produced|created|authored|written|made|developed) (?:(?:entirely|fully|mostly|primarily|or) ){0,3}(?:by|using|with) (?:an? )?(?:generative )?(?:ai|llms?|coding agents?)\b/
  const modifier=/\b(?:ai|llm|agent)[- ](?:assisted|generated|authored|written|created) (?:code|patches|contributions?|prs?|pull requests?)\b(?! (?:reviews?|comments?|descriptions?|titles?))/
  const subject=sentence.match(deliverable)
  if (!subject || !modifier.test(sentence) && !viaTool.test(sentence.slice(subject.index))) return
  if (/\b(?:descriptions?|artwork|discussions?|comments?|texts?|translations?|images?|documentation|media|tests?|reports?)\b/.test(sentence)) return
  if (/\b(?:without|unless|until|except|primarily|mostly|predominantly|entirely|unreviewed|unchecked|if|when|for|suspected|from)\b/.test(sentence) || restricted.test(sentence)) return 'conditional'
  return 'forbid'
}

export function* coding({text,heading,neighbors=[]}) {
  const conditionalUse=/^if (?:you |contributors? )?(?:use|using|plan to use|are (?:going to use|using)) (?:an? )?(?:ai|llms?)\b/.test(text)
  if (conditionalUse && /(?:contribut|work on|working on|develop|coding|implement|code)/.test(text) &&
      /(?:require the following|please make sure|you must|please:)/.test(text) &&
      !/not |never |don't|disclos|descriptions?|comments?|artwork/.test(text)) {
    yield ['coding','conditional',undefined,'使用工具会触发额外要求，不足以推定具体用途获准。','scope']
  }
  if (text.endsWith(':') && !text.includes('. ')) return
  const guarded=[...neighbors,text].some(line=>requiredCheck.test(line) && !/maintainers? must|reviewers? must|before merg|not required/.test(line))
  if (/禁止使用\s*ai\s*(?:生成|编写)代码/.test(text)) yield ['coding','forbid']
  if (/\b(?:can|may) use (?:any|whatever) tools\b.{0,140}human in the loop/.test(text)) yield ['coding','conditional']
  if (!automation.test(text+' '+heading)) return
  const tagged=/\bgood first issues?\b/.test(text)
  if (tagged && /(?:prs?|pull requests?)\b.{0,60}\bai[- ]generated\b.{0,35}\bwill be (?:closed|rejected)/.test(text) && !/\bunless\b|not ai/.test(text)) {
    yield ['label','forbid','submission']
    return
  }
  if (tagged && automation.test(text) && no.test(text) && !/not forbidden|do not forbid/.test(text)) {
    if (/content generation|any (?:ai-generated )?content/.test(text)) yield ['label','forbid','content']
    else if (/\b(?:fix|solve|implement)\b.{0,60}issues?/.test(text) && /(?:tools?|ai|llms?) (?:must not be used|to fix|to solve)/.test(text)) yield ['label','forbid','fix']
    else if (/\b(?:pull requests?|prs?)\b.{0,110}(?:may not|must not|cannot|not allowed)/.test(text)) yield ['label','forbid','submission']
    return
  }
  for (const s of text.split(/(?<=[.!?])\s+/)) {
    if (!automation.test(s) && !automation.test(heading)) continue
    if (/not (?:banned|forbidden|prohibited)|do not (?:forbid|ban)|^if you use this tool|not required|is not considered|for example.{0,50}another project/.test(s)) continue
    const rejected=rejectedOutput(s)
    if (rejected) {
      if (rejected==='forbid') yield ['coding','forbid']
      else yield ['coding','conditional',undefined,'部分生成或辅助提交会被拒绝，请核对适用范围。','limited-ban']
      continue
    }
    if (/\b(?:do not|don't) (?:reject|decline)\b/.test(s) && !/\b(?:if|when|but|unless)\b/.test(s)) continue
    if (/do not (?:categorically |generally )?reject\b/.test(s) && code.test(s) && generated.test(s)) {
      yield ['coding','conditional',undefined,'未一概拒绝，仍需核对范围与条件。','scope']
      continue
    }
    if (/^do not use ai for:/.test(s) && code.test(s)) {
      yield ['coding','conditional',undefined,'禁止用于清单所列的代码创作任务。','limited-ban']
      continue
    }
    if (/^how you may use ai:/.test(s) && /explor\w+|mechanical|coding|codebase/.test(s)) {
      yield ['coding','conditional',undefined,'允许的理解代码和辅助编辑用途有范围限制。','completion']
      continue
    }
    if (completion.test(s) && !/not (?:allowed|permitted)|must not|do not/.test(s) &&
        (permissive.test(s) || /how you may use|can always be used|may always be used/.test(s))) {
      yield ['coding','conditional',undefined,'原文列出补全或机械编辑等有限用途，请逐项核实。','completion']
      continue
    }
    if (background.test(s) && !/\bcod(?:e|ing)\b(?! review)/.test(s)) continue
    const ban=no.test(s) && !/do not (?:list|credit)|do not use.{0,40}(?:communication|text|images|art|music|discussions?|comments?|descriptions?)|never perform/.test(s)
    const output=/\b(?:ai|llm)[ -](?:generated|written|assisted) (?:code|contributions?|patches|content)\b|(?:use|using) (?:ai|llms?) to (?:generate|write|author).{0,42}\bcode\b|(?:ai|llms?).{0,38}(?:writ\w*|generat\w*).{0,30}\bcode\b/.test(s)
    if (ban && output && code.test(s) && !/that (?:contains?|includes?)|copyright|license|licensed|authors?hip field/.test(s)) {
      if (scope.test(s) || restricted.test(s)) {
        yield ['coding','conditional',undefined,'禁止某些类型或规模的代码生成，核对具体限制。','limited-ban']
      } else if (!/recommend|should|if |when |for (?:the|this)|except|unless/.test(s)) {
        yield ['coding','forbid']
      }
      continue
    }
    if (ban && !/can be used.{0,80}but/.test(s)) continue
    if (/^do not use ai for:/.test(text)) continue
    if (automation.test(s) && !/\b(?:not|never|avoid|don't|instead of|no longer)\b/.test(s)) {
      if (qualified.some(pattern=>pattern.test(s)) || welcome.test(s) &&
          (limit.test(s) || safeguard.test(text) || neighbors.some(line=>safeguard.test(line) && !/maintainers? must|reviewers? must|before merg/.test(line)) || /\b(?:but|unless|except)\b/.test(s))) {
        yield ['coding','conditional',undefined,'核对适用任务、本人理解或其他使用条件。','scope']
        continue
      }
      if (welcome.test(s) && !/\b(?:only|examples?|maintainers?|such as|for|to (?:review|document))\b/.test(s)) {
        yield ['coding','allow']
        continue
      }
    }
    if (code.test(s) && automation.test(s) && generated.test(s) && /strongly discouraged|should (?:not|avoid)|not recommended/.test(s)) {
      yield ['coding','caution',undefined,'项目不建议某些生成方式，核对改动规模。','discouraged']
    } else if (code.test(s) && automation.test(s) && generated.test(s) &&
        (/can only be for|only (?:if|when)|will not review|will be rejected|do not (?:categorically )?reject/.test(s) ||
          /contributions? from.{0,25}(?:ai|llm)/.test(s) && /review|disclose/.test(s))) {
      yield ['coding','conditional',undefined,'协作对象、使用程度或任务类型可能影响接受条件。','scope']
    } else if (permissive.test(s) && !/descriptions?|repl(?:y|ies)|comment|writing|text|conversation|communication|discussions?|issues? and|review (?:is|your)|to help (?:with )?review|disclosure (?:is|of)/.test(s)) {
      const explicit=/(?:you (?:can|may)|free to|fine to) use (?:generative )?(?:ai|llms?)\b|\bai use (?:is |was )?(?:allowed|permitted)|welcome the use of ai|ai tool\w*.{0,55}no problem with/.test(s)
      if (automation.test(s) && (code.test(s) || explicit) && !/\b(?:limits?|unrelated)\b/.test(s)) {
        const conditional=guarded || limit.test(s) || /may use llms? (?:and|to)|(?:can|may) be used to assist/.test(s)
        yield ['coding',conditional?'conditional':'allow',undefined,guarded?'相邻条文要求人工把关，请一并核对。':undefined]
      }
    }
  }
}
