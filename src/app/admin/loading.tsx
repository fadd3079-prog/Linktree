import { AdminShellSkeleton, OverviewSkeletonContent } from "@/components/admin/admin-skeletons";

export default function AdminRootLoading() {
  return (
    <AdminShellSkeleton>
      <OverviewSkeletonContent />
    </AdminShellSkeleton>
  );
}
