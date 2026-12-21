import { Hero } from "@/components/site/Hero";
import type { Settings } from "@/db/schema";

// TODO(Task 13): getSettings()
const defaultSettings: Settings = {
  id: 1,
  edition: 2027,
  conferenceStartsAt: null,
  conferenceEndsAt: null,
  locationLine: "Messiah University, Mechanicsburg, PA",
  submissionUrl: null,
  contactEmail: "",
  ieeeStatusText: "",
  updatedAt: new Date(0),
} as Settings;

export default function Home() {
  return <Hero settings={defaultSettings} />;
}
