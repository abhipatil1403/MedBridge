export function validPushEndpoint(value:unknown):value is string {
 if(typeof value!=="string"||value.length>1800)return false;
 try{
  const u=new URL(value);
  return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&!u.hash&&u.pathname.length>1&&
    ["fcm.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com"].includes(u.hostname);
 }catch{return false;}
}
