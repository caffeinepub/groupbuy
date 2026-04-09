import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, UserCog } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useAuthContext } from "../context/AuthContext";

export function ProfileEditPage() {
  const { user, updateProfile } = useAuthContext();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Pre-fill once user data loads
  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setPhone(user.phone ?? "");
    }
  }, [user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Full name is required.");
      return;
    }
    if (!email.trim()) {
      setError("Email address is required.");
      return;
    }
    setSaving(true);
    setError("");
    const result = await updateProfile(name.trim(), email.trim(), phone.trim());
    setSaving(false);
    if (result.success) {
      toast.success("Profile updated");
      void navigate({ to: "/" });
    } else {
      setError(result.error ?? "Failed to update profile. Please try again.");
    }
  }

  return (
    <div
      className="flex items-center justify-center min-h-[calc(100vh-4rem)] bg-background p-6"
      data-ocid="profile-edit-page"
    >
      <div className="w-full max-w-md">
        {/* Back link */}
        <button
          type="button"
          onClick={() => void navigate({ to: "/" })}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
          data-ocid="profile-edit-back"
        >
          <ArrowLeft size={15} />
          Back to dashboard
        </button>

        <div className="bg-card border border-border rounded-2xl shadow-elevated p-8">
          {/* Icon */}
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary/10 text-primary mb-5">
            <UserCog size={22} />
          </div>

          <h1 className="text-2xl font-display font-bold text-foreground mb-1 tracking-tight">
            Edit Profile
          </h1>
          <p className="text-sm text-muted-foreground mb-7">
            Update your name, email, and phone number.
          </p>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-5"
            data-ocid="profile-edit-form"
            noValidate
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-name">
                Full name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sarah Chen"
                autoComplete="name"
                required
                data-ocid="input-name"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-email">
                Email address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sarah@example.com"
                autoComplete="email"
                required
                data-ocid="input-email"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-phone">Phone number</Label>
              <Input
                id="edit-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 000 0000"
                autoComplete="tel"
                data-ocid="input-phone"
              />
            </div>

            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={saving}
              className="mt-1 bg-primary text-primary-foreground hover:bg-primary/90 transition-smooth py-5 text-sm font-semibold rounded-xl"
              data-ocid="profile-edit-submit"
            >
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </form>
        </div>

        <p className="text-xs text-muted-foreground text-center mt-5">
          Your details are only shared with group admins when you participate in
          a group buy.
        </p>
      </div>
    </div>
  );
}
