import NotificationList from "@/components/ui/NotificationList";

export default function StudentNotificationsPage() {
  return <NotificationList endpoint="/api/student/notifications" />;
}