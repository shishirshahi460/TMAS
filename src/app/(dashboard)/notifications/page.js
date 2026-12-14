import NotificationList from "@/components/ui/NotificationList";

export default function StaffNotificationsPage() {
  return <NotificationList endpoint="/api/inbox" />;
}