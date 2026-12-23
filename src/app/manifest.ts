import type {MetadataRoute} from "next";
export default function manifest():MetadataRoute.Manifest{
 return {name:"MedBridge India",short_name:"MedBridge",start_url:"/",scope:"/",display:"standalone",background_color:"#FFFFFF",theme_color:"#0B5C4C",icons:[192,512].map(size=>({src:"/app-icon/"+size,sizes:size+"x"+size,type:"image/png"}))};
}
