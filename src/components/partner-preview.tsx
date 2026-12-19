"use client";

import { useState, type ReactNode } from "react";
import { Check, Plane } from "./ui-icons";

const money = (amount: number) => "₹" + amount.toLocaleString("en-IN");

function Action({ label, result, disabled = false }: {
  label: string; result: string; disabled?: boolean;
}) {
  const [done, setDone] = useState(false);
  return <div className="pd-action">
    <div role="status">{done && <span><Check size={16} />{result}</span>}</div>
    <button type="button" disabled={disabled} onClick={() => setDone(!done)}
      className={done ? "partner-text-link" : "editorial-button"}>
      {done ? "Undo" : label}
    </button>
  </div>;
}

function Options({ label, options, value, change }: {
  label: string; options: string[]; value: number; change: (index: number) => void;
}) {
  return <div className="pd-options" role="group" aria-label={label}>
    {options.map((option, i) => <button type="button" key={option}
      aria-pressed={value === i} onClick={() => change(i)}>{option}</button>)}
  </div>;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="pd-row"><span>{label}</span><strong>{children}</strong></div>;
}

export function QuotePreview() {
  const [price, setPrice] = useState("350000");
  const valid = /^[1-9]\d{0,7}$/.test(price);
  return <>
    <h2>Knee replacement</h2>
    <p>Quote request · Kenya to Mumbai</p>
    <Row label="Expected arrival">18 July</Row>
    <Row label="Medical reports">3 attached</Row>
    <label className="pd-price">Treatment estimate (INR)
      <input inputMode="numeric" maxLength={8} value={price} aria-invalid={!valid}
        onChange={event => setPrice(event.target.value)} />
    </label>
    <Row label="Quotation">{valid ? money(Number(price)) : "Enter a positive whole amount"}</Row>
    <Action key={price} disabled={!valid} label="Prepare quotation" result={money(Number(price)) + " quote prepared"} />
  </>;
}

export function FlightPreview() {
  const [slot, setSlot] = useState(0);
  const [start, end, fare] = [["06:10", "08:20", 12600], ["14:15", "16:25", 14200]][slot];
  return <>
    <h2>Delhi to Pune</h2>
    <p>18 July · 2 passengers · Nonstop</p>
    <div className="pd-flight">
      <div>DEL<strong>{start}</strong></div>
      <span><Plane size={20}/>2h 10m</span>
      <div>PNQ<strong>{end}</strong></div>
    </div>
    <Options label="Departure" options={["Morning", "Afternoon"]} value={slot} change={setSlot}/>
    <Row label="Total for two">{money(Number(fare))}</Row>
    <Action key={slot} label="Preview sending itinerary" result={start + " itinerary ready · No message sent"}/>
  </>;
}

export function RidePreview() {
  const [car, setCar] = useState(0);
  const vehicles = ["Sedan", "MPV"];
  return <>
    <h2>Airport pickup</h2>
    <p>18 July · 2 passengers · 2 bags</p>
    <div className="pd-route">
      <Row label="Pune Airport">09:00</Row>
      <Row label="Hospital, Shivajinagar">09:40</Row>
    </div>
    <Options label="Vehicle" options={vehicles} value={car} change={setCar}/>
    <Row label="12 km · 40 min">{money(car ? 1150 : 850)}</Row>
    <Action key={car} label="Accept assignment" result={vehicles[car] + " pickup accepted for 09:00"}/>
  </>;
}

export function StayPreview() {
  const [night, setNight] = useState(3);
  const [room, setRoom] = useState(0);
  const rate = room ? 3800 : 2600;
  return <>
    <h2>Stay near the hospital</h2>
    <p>Check in 18 July · Select a checkout date</p>
    <div className="pd-week" role="group" aria-label="July checkout date">
      {Array.from({length: 7}, (_, i) => <button key={i} type="button" disabled={!i}
        aria-label={18+i+" July"} aria-pressed={night === i} data-stay={i < night}
        onClick={() => setNight(i)}>{18+i}</button>)}
    </div>
    <Options label="Room" options={["Twin room", "Studio"]} value={room} change={setRoom}/>
    <Row label={night + (night === 1 ? " night" : " nights") + " × " + money(rate)}>{money(rate * night)}</Row>
    <Action key={room+"-"+night} label="Confirm availability"
      result={(room ? "Studio" : "Twin room") + " available 18–" + (18+night) + " July"}/>
  </>;
}

export function LanguagePreview() {
  const [time, setTime] = useState(0);
  const slots = ["10:30", "13:00", "16:30"];
  return <>
    <h2>Arabic to English</h2>
    <p>19 July · Specialist consultation</p>
    <Row label="Format">Video call</Row>
    <Row label="Duration">45 minutes</Row>
    <p>Choose a start time (IST)</p>
    <Options label="Session time in IST" options={slots} value={time} change={setTime}/>
    <Action key={time} label="Accept session" result={"Session accepted for " + slots[time] + " IST"}/>
  </>;
}

export function RecoveryPreview() {
  const [count, setCount] = useState(1);
  const sessions = ["Initial assessment", "Mobility session", "Home exercises", "Follow-up review"];
  return <>
    <h2>Rehabilitation plan</h2>
    <p role="status">{count} of 4 sessions complete</p>
    <progress value={count} max={4} aria-label="Recovery sessions completed"/>
    {sessions.map((name, i) => <Row key={name} label={name}>
      {i < count ? "Completed" : (20 + 2*i) + " July"}
    </Row>)}
    <div className="pd-action">
      {count < 4 && <button type="button" className="editorial-button" onClick={() => setCount(count+1)}>
        Complete next session
      </button>}
      {count > 0 && <button type="button" className="partner-text-link" onClick={() => setCount(count-1)}>Undo</button>}
    </div>
  </>;
}

export function PartnerPreview({ children, title }: { children: ReactNode; title: string }) {
  const [version, setVersion] = useState(0);
  return <section className="partner-demo" aria-label={title + " workspace preview"}>
    <div className="pd-bar">
      <strong>{title}</strong>
      <button type="button" onClick={() => setVersion(version+1)}>Reset demo</button>
    </div>
    <div className="pd-content" key={title+version}>{children}</div>
    <div className="pd-note">Interactive demo · Sample data only. Nothing is sent or saved.</div>
  </section>;
}
