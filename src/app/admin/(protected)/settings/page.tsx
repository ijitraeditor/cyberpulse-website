import { Suspense } from "react";
import { getSettingsStrict } from "@/db/queries/settings";
import { requirePageRole } from "@/lib/require-page-role";
import { utcToNyWall } from "@/lib/time";
import { SettingsForm } from "./SettingsForm";

async function SettingsEditor() {
  await requirePageRole("admin");
  const s = await getSettingsStrict();
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Settings</h1>
      <div className="mt-6">
        <SettingsForm
          defaults={{
            conferenceStartsAt: utcToNyWall(s.conferenceStartsAt),
            conferenceEndsAt: utcToNyWall(s.conferenceEndsAt),
            locationLine: s.locationLine,
            submissionUrl: s.submissionUrl ?? "",
            contactEmail: s.contactEmail,
            ieeeStatusText: s.ieeeStatusText,
          }}
        />
      </div>
    </>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsEditor />
    </Suspense>
  );
}
