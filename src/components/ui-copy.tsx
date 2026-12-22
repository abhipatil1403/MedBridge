"use client";
import {useLanguage} from "@/context/language-context";

/** Plain authored copy only. No additional markup in headings, tables or buttons. */
export function UiCopy({value}:{value:string}){
 const {t}=useLanguage();
 return <>{t(value)}</>;
}
