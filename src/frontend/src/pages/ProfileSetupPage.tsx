import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useAuthContext } from "../context/AuthContext";

export function ProfileSetupPage() {
  const { updateProfile, isNewUser } = useAuthContext();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Already has profile — redirect home
  if (!isNewUser && name === "") {
    void navigate({ to: "/" });
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Full name is required.");
      return;
    }
    setSaving(true);
    setError("");
    const result = await updateProfile(name.trim(), email.trim(), phone.trim());
    setSaving(false);
    if (result.success) {
      void navigate({ to: "/" });
    } else {
      setError(result.error ?? "Failed to save profile. Please try again.");
    }
  }

  return (
    <div
      className="flex items-center justify-center min-h-[calc(100vh-4rem)] bg-background p-6"
      data-ocid="profile-setup-page"
    >
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-card border border-border rounded-2xl shadow-elevated p-8">
          {/* Icon */}
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary/10 text-primary mb-5">
            <span className="text-2xl" role="img" aria-label="Wave">
              👋
            </span>
          </div>

          <h1 className="text-2xl font-display font-bold text-foreground mb-1 tracking-tight">
            Welcome to GroupBuy
          </h1>
          <p className="text-sm text-muted-foreground mb-7">
            Tell us a little about yourself to get started with your community.
          </p>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-5"
            data-ocid="profile-setup-form"
            noValidate
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="setup-name">
                Full name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="setup-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sarah Chen"
                autoComplete="name"
                required
                data-ocid="input-name"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="setup-email">Email address</Label>
              <Input
                id="setup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sarah@example.com"
                autoComplete="email"
                data-ocid="input-email"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="setup-phone">Phone number</Label>
              <Input
                id="setup-phone"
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
              data-ocid="profile-setup-submit"
            >
              {saving ? "Saving…" : "Complete profile setup"}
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
