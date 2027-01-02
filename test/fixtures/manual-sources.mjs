// Loaded by the manual CLI integration test only. No network or model calls.
const sha='b'.repeat(40)
const pages=new Map([
  ['/repos/demo/project',{full_name:'demo/project',private:false,default_branch:'main'}],
  ['/repos/demo/project/commits',[{sha}]],
  ['/repos/demo/project/git/trees/'+sha,{tree:[{type:'blob',mode:'100644',path:'CONTRIBUTING.md'}]}]
])
globalThis.fetch=async (url,options)=>{
  if (options.method!=='GET' || options.credentials!=='omit') throw Error('Unexpected method')
  const {pathname,hostname}=new URL(url)
  if (hostname==='api.github.com') {
    if (pathname==='/repos/demo/.github/commits') return new Response('',{status:404})
    if (pages.has(pathname)) return Response.json(pages.get(pathname))
  }
  if (hostname==='raw.githubusercontent.com' && pathname==='/demo/project/'+sha+'/CONTRIBUTING.md') {
    return new Response(['# Audience','Fluency in Norwegian.','Proof is optional.','# History',
      ...Array(300).fill('The campus was a farm long ago.'),process.env.WORKBENCH_TEST_SUFFIX??''].join('\n\n'))
  }
  throw Error('External request blocked')
}
