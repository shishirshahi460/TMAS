"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Trash2, Loader2, Save } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Avatar from "@/components/ui/Avatar";
import Toast from "@/components/ui/Toast";
import { Input } from "@/components/ui/Field";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const OUTPUT_SIZE = 256;

// Crops to a centered square, resizes to 256x256 and returns a small JPEG data URL
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read this image"));
    };
    img.src = url;
  });
}

export default function ProfilePage() {
  const fileRef = useRef(null);
  const [user, setUser] = useState(null);
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((r) => {
        if (r.success) {
          setUser(r.user);
          setName(r.user.name);
          setPhoto(r.user.photo || "");
        }
        setLoading(false);
      });
  }, []);

  async function onPick(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allows choosing the same file again
    if (!file) return;

    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      return setToast({ type: "error", text: "Please choose a JPEG, PNG or WebP image." });
    }
    if (file.size > MAX_FILE_BYTES) {
      return setToast({ type: "error", text: "Image is too large. Maximum 5 MB." });
    }
    try {
      setPhoto(await resizeImage(file));
    } catch (err) {
      setToast({ type: "error", text: err.message });
    }
  }

  const dirty = user && (name.trim() !== user.name || photo !== (user.photo || ""));

  async function save(e) {
    e.preventDefault();
    setToast(null);
    setSaving(true);
    try {
      const res = await (
        await fetch("/api/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, photo }),
        })
      ).json();

      if (!res.success) {
        setToast({ type: "error", text: res.error || "Could not update profile." });
        return;
      }

      setUser((u) => ({ ...u, ...res.user }));
      setName(res.user.name);
      setPhoto(res.user.photo);
      window.dispatchEvent(new CustomEvent("tmas:profile-updated", { detail: res.user }));
      setToast({ type: "success", text: "Profile updated successfully." });
    } catch {
      setToast({ type: "error", text: "Something went wrong. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  // Removes the photo from the database immediately
  async function removePhoto() {
    if (!confirm("Remove your profile photo?")) return;
    setToast(null);
    setSaving(true);
    try {
      const res = await (
        await fetch("/api/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photo: "" }),
        })
      ).json();

      if (!res.success) {
        setToast({ type: "error", text: res.error || "Could not remove photo." });
        return;
      }

      setPhoto("");
      setUser((u) => ({ ...u, photo: "" }));
      window.dispatchEvent(new CustomEvent("tmas:profile-updated", { detail: { photo: "" } }));
      setToast({ type: "success", text: "Profile photo removed." });
    } catch {
      setToast({ type: "error", text: "Something went wrong. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24 text-neutral-500">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <Toast toast={toast} onClose={closeToast} />

      <PageHeader title="My Profile" description="Update your name and profile photo." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1">
          <CardBody className="flex flex-col items-center text-center">
            <Avatar name={name} photo={photo} size={112} />
            <p className="mt-4 font-semibold">{name || "Your name"}</p>
            <p className="text-sm text-neutral-500">{user?.roleLabel}</p>
            <p className="text-xs text-neutral-400 mt-1 break-all">{user?.email}</p>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Edit profile" />
          <CardBody>
            <form onSubmit={save} className="space-y-5">
              <div>
                <p className="block text-sm font-medium mb-2">Profile photo</p>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={onPick}
                    className="hidden"
                  />
                  <Button type="button" variant="secondary" onClick={() => fileRef.current?.click()}>
                    <Camera size={16} /> {photo ? "Change photo" : "Upload photo"}
                  </Button>
                  {photo && (
                    <Button type="button" variant="ghost" onClick={removePhoto} disabled={saving}>
                      <Trash2 size={16} /> Remove
                    </Button>
                  )}
                </div>
                <p className="text-xs text-neutral-400 mt-2">
                  JPEG, PNG or WebP, up to 5 MB. It is cropped to a square automatically.
                </p>
              </div>

              <Input
                label="Display name"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-neutral-500 mb-1">Email</p>
                  <p className="font-medium break-all">{user?.email}</p>
                </div>
                <div>
                  <p className="text-neutral-500 mb-1">Role</p>
                  <p className="font-medium">{user?.roleLabel}</p>
                </div>
              </div>
              <p className="text-xs text-neutral-400">
                Email and role can only be changed by a Super Admin.
              </p>

              <div className="flex justify-end">
                <Button type="submit" disabled={saving || !dirty}>
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {saving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}