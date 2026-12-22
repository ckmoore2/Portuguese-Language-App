import { COMPANY_NAME } from "@/lib/brand";
import { ownerDetails } from "@/lib/config";

/** Who runs the app. Portuguese law and the GDPR both want this easy to find. */
export function OwnerBlock() {
  const owner = ownerDetails();
  if (!owner) {
    return (
      <p className="max-w-prose border-l-4 border-brick bg-card px-4 py-3">
        <strong>Draft.</strong> {COMPANY_NAME}&apos;s legal name, address and contact email haven&apos;t been added yet. New accounts stay closed until they are.
      </p>
    );
  }
  return (
    <address className="not-italic">
      {owner.legalName}<br />{owner.address}<br /><a className="underline" href={`mailto:${owner.email}`}>{owner.email}</a>
      {owner.registration && <><br />{owner.registration}</>}
    </address>
  );
}
