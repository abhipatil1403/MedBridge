"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { useState } from "react";
import Link from "@/components/workspace-link";
import { recoveryStories } from "@/data/landing-page";
export function PatientStoriesDirectory() {
  const {t:uiLabel}=useInterfaceLanguage();
  const [query,setQuery]=useState("");const [care,setCare]=useState("");
  const stories=recoveryStories.filter(s=>(!care||s.care===care)&&`${s.name} ${s.care} ${s.summary}`.toLowerCase().includes(query.toLowerCase()));
  return <section><div className="care-story-filters"><label>Search journeys<input className="editorial-field mt-2" value={query} onChange={e=>setQuery(e.target.value)} placeholder={uiLabel("Treatment or topic")} /></label><label>Care area<select className="editorial-field mt-2" value={care} onChange={e=>setCare(e.target.value)}><option value="">All care areas</option>{recoveryStories.map(s=><option key={s.id}>{s.care}</option>)}</select></label></div><p className="care-price-note" role="status">{stories.length} illustrative journeys</p><div className="care-story-grid">{stories.map(s=><article key={s.id}><span className="care-story-initials" aria-hidden="true">{s.initials}</span><p className="landing-eyebrow">{s.care}</p><h2>{s.name}</h2><p>{s.summary}</p><span className="care-price-note">{s.person}</span><Link className="landing-button-secondary" href={`/patient-stories/${s.id}`}>Read the journey <ActionArrow /></Link></article>)}</div>{!stories.length&&<p>No journeys match these filters. <button className="landing-text-link" onClick={()=>{setQuery("");setCare("");}}><UiCopy value="Clear filters"/></button></p>}</section>;
}
