"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { WEEKDAYS, weekdayOf } from "@/lib/schedule";
import { todayString } from "@/lib/date";
import { cn } from "@/lib/utils";

export default function StudentRoutinePage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const today = weekdayOf(todayString());

  useEffect(() => {
    fetch("/api/student/routine")
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res);
        else setError(res.error || "Could not load routine");
      })
      .catch(() => setError("Could not load routine"));
  }, []);

  if (error) {
    return (
      <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>
    );
  }

  if (!data) {
    return (
      <div className="flex justify-center py-24 text-neutral-500"><Loader2 className="animate-spin" /></div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Routine"
        description={`${data.course || "Your course"} | ${data.shift} shift`}
      />

      <div className="space-y-3">
        {data.days.map((d) => (
          <Card key={d.day} className={cn(d.day === today && "border-black")}>
            <CardBody className="flex flex-col sm:flex-row sm:items-start gap-3">
              <div className="sm:w-36 flex items-center gap-2">
                <p className="font-semibold">{WEEKDAYS[d.day].long}</p>
                {d.day === today && <Badge variant="Present">Today</Badge>}
              </div>

              <div className="flex-1">
                {d.items.length === 0 ? (
                  <p className="text-sm text-neutral-400">No scheduled class</p>
                ) : (
                  <ul className="space-y-2">
                    {d.items.map((i) => (
                      <li key={i._id} className="rounded-lg bg-neutral-100 p-3 text-sm">
                        <p className="font-medium">{data.course}</p>
                        <p className="text-neutral-600">{i.session} | {i.time}</p>
                        {i.note && <p className="text-xs text-neutral-500 mt-1">{i.note}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}