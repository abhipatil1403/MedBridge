import { TravelBookingEngine } from "@/components/travel-booking-engine";
import { TravelPageIntro } from "@/components/travel-page-intro";
export const metadata = { title: "Flights & stays | MedBridge India" };
export default function Page() {
  return (
    <div className="editorial-page">
      <TravelPageIntro />
      <TravelBookingEngine />
    </div>
  );
}
