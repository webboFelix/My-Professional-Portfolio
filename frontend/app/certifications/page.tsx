import { CertificateGallery } from "@/components/Certifications/CertificateGallery";
import { Matrix3D } from "@/components/Effects/Matrix3D";

export default function CertificationsPage() {
  return (
    <div className="relative min-h-screen px-4 py-8 lg:px-10 lg:py-12">
      <Matrix3D />
      <div className="relative z-10">
        <CertificateGallery />
      </div>
    </div>
  );
}
