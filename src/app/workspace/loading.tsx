export default function Loading(){
 return <div aria-busy="true" role="status" className="mx-auto grid max-w-6xl gap-4 p-6 sm:grid-cols-2">{[0,1,2,3].map(i=><div key={i} className="space-y-4 rounded-2xl border p-5 motion-safe:animate-pulse"><div className="h-5 w-1/3 rounded bg-slate-100"/><div className="h-3 rounded bg-slate-100"/><div className="h-3 w-2/3 rounded bg-slate-100"/></div>)}</div>
}
