import type { Metadata } from "next";
import { CertificateDetails } from "@/components/Certifications/CertificateDetails";

export const metadata: Metadata = {
  title: "Certificate Details | Webbo Felix",
  description: "Published professional certification details and issuer verification links.",
};

export default function CertificatePage({ params }: { params: { id: string } }) {
  return (
    <div className="relative min-h-screen px-4 py-8 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-6xl">
        <CertificateDetails id={params.id} />
      </div>
    </div>
  );
}
