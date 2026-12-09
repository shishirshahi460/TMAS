"use client";

import { useEffect, useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";

export default function InstallApp() {
  const [promptEvent, setPromptEvent] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
    setInstalled(!!standalone);
    setIsIos(/iphone|ipad|ipod/i.test(window.navigator.userAgent));

    const onPrompt = (e) => {
      e.preventDefault();
      setPromptEvent(e);
    };
    const onInstalled = () => setInstalled(true);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!promptEvent) return;
    promptEvent.prompt();
    await promptEvent.userChoice;
    setPromptEvent(null);
  }

  return (
    <Card className="mt-4">
      <CardHeader title="Install app" description="Add TMAS to your phone's home screen." />
      <CardBody>
        {installed ? (
          <p className="text-sm flex items-center gap-2">
            <Smartphone size={16} /> TMAS is installed on this device.
          </p>
        ) : promptEvent ? (
          <Button onClick={install}>
            <Download size={16} /> Install TMAS
          </Button>
        ) : isIos ? (
          <p className="text-sm text-neutral-600">
            iPhone / iPad: open this site in <b>Safari</b>, tap the <b>Share</b> button, then choose{" "}
            <b>Add to Home Screen</b>.
          </p>
        ) : (
          <p className="text-sm text-neutral-600">
            Android: open this site in <b>Chrome</b>, tap the <b>⋮ menu</b>, then choose{" "}
            <b>Install app</b> (or <b>Add to Home screen</b>).
          </p>
        )}
      </CardBody>
    </Card>
  );
}