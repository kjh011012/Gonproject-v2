import { ProtectedServiceExport } from "../../components/admin/ProtectedServiceExport";
import { AdminServiceReports } from "./AdminServiceReports";
import { Construction } from "lucide-react";

interface PlaceholderProps {
  title: string;
  description?: string;
}

export function AdminPlaceholder({ title, description }: PlaceholderProps) {
  return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 rounded-2xl bg-[#F2EBDD] flex items-center justify-center mx-auto mb-4">
          <Construction size={28} className="text-[#7A6C55]" />
        </div>
        <h2 className="text-lg text-[#111827] mb-2" style={{ fontWeight: 700 }}>{title}</h2>
        <p className="text-sm text-gray-500 leading-relaxed">
          {description || "이 페이지는 준비 중입니다. Supabase 연동 후 데이터 기반으로 구현됩니다."}
        </p>
      </div>
    </div>
  );
}

export function AdminReports() {
  return <AdminServiceReports />;
}

export function AdminExport() {
  return <div className="space-y-5"><AdminServiceReports exportOnly /><ProtectedServiceExport /></div>;
}
