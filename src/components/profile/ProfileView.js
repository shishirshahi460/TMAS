"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Trash2, Loader2, Settings, Pencil } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Toast from "@/components/ui/Toast";
import { Input } from "@/components/ui/Field";
import { Card } from "@/components/ui/Card";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const OUTPUT_SIZE = 256;

// Crops to a centered square, resizes to 256x256 and returns a small JPEG data URL
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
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

// config: { meUrl, userKey, profileUrl, passwordUrl, minPassword, event, getRoleLine(user, extra) }
export default function ProfileView({ config }) {
  const fileRef = useRef(null);
  const [user, setUser] = useState(null);
  const [extra, setExtra] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ name: "", bio: "", photo: "" });
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const [setOpen, setSetOpen] = useState(false);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState("");

  useEffect(() => {
    fetch(config.meUrl)
      .then((r) => r.json())
      .then((r) => {
        if (r.success) setUser(r[config.userKey]);
        setLoading(false);
      });
    if (config.extraUrl) {
      fetch(config.extraUrl).then((r) => r.json()).then((r) => r.success && setExtra(r.data));
    }
  }, [config]);

  function openEdit() {
    setForm({ name: user.name, bio: user.bio || "", photo: user.photo || "" });
    setEditError("");
    setEditOpen(true);
  }

  async function onPick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setEditError("Please choose a JPEG, PNG or WebP image.");
    if (file.size > MAX_FILE_BYTES) return setEditError("Image is too large. Maximum 5 MB.");
    try {
      setEditError("");
      setForm((f) => ({ ...f, photo: "" }));
      const photo = await resizeImage(file);
      setForm((f) => ({ ...f, photo }));
    } catch (err) {
      setEditError(err.message);
    }
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setEditError("");
    try {
      const res = await (
        await fetch(config.profileUrl, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: form.name, bio: form.bio, photo: form.photo }),
        })
      ).json();
      if (!res.success) return setEditError(res.error || "Could not update profile.");
      setUser((u) => ({ ...u, ...res.user }));
      window.dispatchEvent(new CustomEvent(config.event, { detail: res.user }));
      setEditOpen(false);
      setToast({ type: "success", text: "Profile updated successfully." });
    } catch {
      setEditError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    setPwError("");
    if (pw.newPassword !== pw.confirm) return setPwError("New passwords do not match.");
    if (pw.newPassword.length < config.minPassword) {
      return setPwError(`New password must be at least ${config.minPassword} characters.`);
    }
    setPwSaving(true);
    try {
      const res = await (
        await fetch(config.passwordUrl, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPassword: pw.currentPassword, newPassword: pw.newPassword }),
        })
      ).json();
      if (!res.success) return setPwError(res.error || "Could not update password.");
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      setSetOpen(false);
      setToast({ type: "success", text: "Password updated successfully." });
    } catch {
      setPwError("Something went wrong. Please try again.");
    } finally {
      setPwSaving(false);
    }
  }

  if (loading) {
    return <div className="flex justify-center py-24 text-neutral-500"><Loader2 className="animate-spin" /></div>;
  }
  if (!user) return null;

  return (
    <div>
      <Toast toast={toast} onClose={closeToast} />

      <Card className="max-w-lg mx-auto mt-2">
        <div className="flex flex-col items-center text-center px-6 py-10">
          <Avatar name={user.name} photo={user.photo} size={112} />
          <h1 className="mt-5 text-2xl font-semibold text-neutral-800">{user.name}</h1>
          <p className="mt-1 text-sm font-medium text-neutral-500">{config.getRoleLine(user, extra)}</p>

          <p className={`mt-4 text-sm max-w-sm whitespace-pre-wrap ${user.bio ? "text-neutral-700" : "text-neutral-400"}`}>
            {user.bio || "No bio added yet."}
          </p>

          <div className="mt-6 flex items-center gap-2">
            <Button onClick={openEdit}>
              <Pencil size={16} /> Edit Profile
            </Button>
            <Button
              variant="secondary"
              className="!px-3"
              onClick={() => {
                setPwError("");
                setSetOpen(true);
              }}
              aria-label="Account settings"
              title="Account settings"
            >
              <Settings size={18} />
            </Button>
          </div>
        </div>
      </Card>

      {/* Edit profile */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Profile">
        <form onSubmit={save} className="space-y-4">
          {editError && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{editError}</div>
          )}

          <div className="flex items-center gap-4">
            <Avatar name={form.name} photo={form.photo} size={72} />
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} className="hidden" />
              <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                <Camera size={14} /> {form.photo ? "Change photo" : "Upload photo"}
              </Button>
              {form.photo && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setForm({ ...form, photo: "" })}>
                  <Trash2 size={14} /> Remove
                </Button>
              )}
            </div>
          </div>

          <Input
            label="Full name"
            required
            minLength={2}
            maxLength={60}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />

          <div>
            <label className="block text-sm font-medium mb-1.5">Bio</label>
            <textarea
              rows={3}
              maxLength={200}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Write a short introduction"
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
            />
            <p className="text-xs text-neutral-400 mt-1 text-right">{form.bio.length}/200</p>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
          </div>
        </form>
      </Modal>

      {/* Account settings */}
      <Modal open={setOpen} onClose={() => setSetOpen(false)} title="Account Settings">
        <form onSubmit={changePassword} className="space-y-4">
          <p className="text-sm font-medium text-neutral-800">Change password</p>
          {pwError && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{pwError}</div>
          )}
          <Input label="Current password" type="password" required autoComplete="current-password" value={pw.currentPassword}
            onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          <Input label={`New password (min ${config.minPassword} characters)`} type="password" required autoComplete="new-password"
            value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          <Input label="Confirm new password" type="password" required autoComplete="new-password" value={pw.confirm}
            onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={() => setSetOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pwSaving}>{pwSaving ? "Updating..." : "Update Password"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}