import {verify} from './semantic.mjs'

// Keep only the fields needed to revalidate located findings. Discard other
// pasted content. No task data, old line numbers or links are reused.
export function remember(report) {
  if (!report.accepted.length) return
  const findings=report.accepted.map(({action,status,condition,evidence})=>({
    action,status,condition,evidence:evidence.map(({file,quote})=>({file,quote}))
  }))
  return {snapshot:report.snapshot,findings}
}

export function recall(packet,previous) {
  if (!previous || packet.snapshot!==previous.snapshot) return
  const report=verify(packet,previous)
  if (report.rejected.length || !report.accepted.length) return
  return report
}
