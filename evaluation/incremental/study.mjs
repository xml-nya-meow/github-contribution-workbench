import primary from './roster.json' with {type:'json'}
import long from '../continued/roster.json' with {type:'json'}

// Explicit opt-in. Never infer a study from outcome files or folder names.
export function experiment(args=process.argv.slice(2)) {
  const continued=args.at(-1)==='--continued'
  const path=new URL(continued?'../continued/':'./',import.meta.url)
  return {args:continued?args.slice(0,-1):args,continued,roster:continued?long:primary,path}
}
