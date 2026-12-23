export async function coordinate(op:string,values:Record<string,unknown>={}){
 const response=await fetch("/api/coordination",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...values,op}),cache:"no-store"});
 if(!response.ok)throw Error("Unavailable or changed. Check your permissions and refresh.");
 return response.json();
}
