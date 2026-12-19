import { TravelBookingEngine } from "@/components/travel-booking-engine";
import { TravelPageIntro } from "@/components/travel-page-intro";
export const metadata = { title: "Flights & stays | MedBridge India" };
import { INDIAN_HUBS, ORIGINS } from "@/lib/travel-hubs";
export default async function Page({searchParams}: {
  searchParams: Promise<Record<string,string|string[]|undefined>>
}) {
  const q = await searchParams;
  const hub = INDIAN_HUBS.find(h => h.code === q.to);
  const origin = ORIGINS.find(o => o.code === q.from);
  const tab = q.tab === "hotels" ? "hotels" : "flights";
  return (
    <div className="editorial-page">
      <TravelPageIntro />
      <TravelBookingEngine key={[tab,hub?.code,origin?.code,q.depart,q.end,q.people].join("-")}
        initialTab={tab} initialOrigin={origin?.code} initialDestHub={hub?.code}
        initialCity={hub?.city} initialHospitalArea={hub?.city}
        initialDepartureDate={validDate(q.depart)} initialReturnDate={validDate(q.end)}
        initialPassengers={typeof q.people === "string" && /^[1-9]$/.test(q.people) ? Number(q.people) : undefined}
      />
    </div>
  );
}

function validDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
  const date = new Date(value);
  if (Number.isFinite(date.valueOf()) && date.toISOString().startsWith(value)) return value;
}
